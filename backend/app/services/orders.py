from __future__ import annotations

from collections import Counter
from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.config import Settings
from app.domain.demo_states import DemoOrderSpec, build_demo_order_specs
from app.domain.workflow import can_demo_pay, can_edit_order
from app.errors import InvoiceError, OrderConflictError, OrderNotFoundError, OrderValidationError
from app.models import DemoSession, Invoice, Order, OrderItem, utcnow
from app.schemas import (
    EditOrderIn,
    InvoiceOut,
    OrderItemOut,
    OrderOut,
    OrderPreviewItemOut,
    OrderSummaryOut,
    PayerOut,
)
from app.services.invoices import (
    SEED_STORAGE_KEY,
    generate_revised_invoice,
    resolve_invoice_path,
)
from app.services.seed import SeedOrder, load_seed

EDITABLE_ITEM_STATUSES = frozenset({"matched", "removed"})
FINAL_TOTAL_WORKFLOW_STATUSES = frozenset({"offer_ready", "processing", "shipped", "completed"})


def _as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


def _initial_invoice(seed: SeedOrder, created_at: datetime | None = None) -> Invoice:
    invoice = seed.invoice
    return Invoice(
        revision=0,
        number=invoice.number,
        filename=invoice.filename,
        storage_key=SEED_STORAGE_KEY,
        is_training=invoice.is_training,
        note=invoice.note,
        created_at=created_at or utcnow(),
    )


def _new_item(seed_item, order: Order, status: str | None = None) -> OrderItem:
    return OrderItem(
        order=order,
        position=seed_item.position,
        client_name=seed_item.client_name,
        supplier_name=seed_item.supplier_name,
        supplier_sku=seed_item.supplier_sku,
        quantity=seed_item.quantity,
        unit=seed_item.unit,
        unit_price_kopecks=seed_item.unit_price_kopecks,
        shipping_eta=seed_item.shipping_eta,
        status=status or seed_item.status,
        image_key=seed_item.image_key,
    )


def _build_seed_order(seed: SeedOrder, session_id: str, spec: DemoOrderSpec) -> Order:
    state = spec.state
    order = Order(
        session_id=session_id,
        number=spec.number,
        workflow_status=state.workflow_status,
        payment_status=state.payment_status,
        offer_revision=0,
        currency=seed.currency,
        payer_name=seed.payer.name,
        payer_inn=seed.payer.inn,
        payer_kpp=seed.payer.kpp,
        payer_address=seed.payer.address,
        payer_email=seed.payer.email,
        payer_is_fictional=seed.payer.is_fictional,
        payer_note=seed.payer.note,
        created_at=spec.created_at,
        updated_at=spec.created_at,
    )
    for seed_item in seed.items:
        status = state.item_10_status if seed_item.position == 10 else seed_item.status
        _new_item(seed_item, order, status=status)
    if spec.number == seed.number:
        order.invoices.append(_initial_invoice(seed, spec.created_at))
    return order


def _seed_demo_cabinet(db: Session, session_id: str, settings: Settings) -> DemoSession:
    seed = load_seed(settings.seed_dir)
    session_row = db.get(DemoSession, session_id)
    if session_row is None:
        session_row = DemoSession(id=session_id)
        db.add(session_row)

    created: list[tuple[DemoOrderSpec, Order]] = []
    for spec in build_demo_order_specs(utcnow()):
        order = _build_seed_order(seed, session_id, spec)
        db.add(order)
        created.append((spec, order))
    db.flush()

    # The source order keeps the supplied PDF byte-for-byte. Every derived
    # request gets its own training invoice with the matching number and date.
    for spec, order in created:
        if spec.number == seed.number:
            continue
        invoice = generate_revised_invoice(
            order,
            0,
            settings,
            invoice_number=f"DEMO-{order.number}",
            issued_at=spec.created_at,
        )
        order.invoices.append(invoice)

    db.commit()
    db.refresh(session_row)
    return session_row


def ensure_demo_cabinet(db: Session, session_id: str, settings: Settings) -> DemoSession:
    """Return the isolated session, seeding all training orders exactly once."""
    session_row = db.get(DemoSession, session_id)
    has_orders = (
        session_row is not None
        and db.scalar(select(Order.id).where(Order.session_id == session_id).limit(1)) is not None
    )
    if not has_orders:
        return _seed_demo_cabinet(db, session_id, settings)

    session_row.last_seen_at = utcnow()
    db.commit()
    return session_row


def get_session_orders(db: Session, session_id: str, settings: Settings) -> list[Order]:
    ensure_demo_cabinet(db, session_id, settings)
    statement = (
        select(Order)
        .where(Order.session_id == session_id)
        .options(selectinload(Order.items), selectinload(Order.invoices))
        .order_by(Order.created_at.desc(), Order.id.desc())
    )
    return list(db.scalars(statement).unique().all())


def get_existing_order(db: Session, session_id: str, number: str) -> Order:
    order = db.scalar(select(Order).where(Order.session_id == session_id, Order.number == number))
    if order is None:
        raise OrderNotFoundError("Заявка не найдена")
    return order


def get_session_order(db: Session, session_id: str, number: str, settings: Settings) -> Order:
    ensure_demo_cabinet(db, session_id, settings)
    return get_existing_order(db, session_id, number)


def current_invoice(order: Order) -> Invoice:
    if not order.invoices:
        raise InvoiceError("У заявки нет счёта")
    return max(order.invoices, key=lambda invoice: invoice.revision)


def invoice_path_for_order(order: Order, settings: Settings) -> Path:
    return resolve_invoice_path(current_invoice(order), settings)


def _totals(order: Order) -> tuple[list[OrderItem], Counter[str], int]:
    sorted_items = sorted(order.items, key=lambda item: item.position)
    counts = Counter(item.status for item in sorted_items)
    total_kopecks = sum(
        (item.unit_price_kopecks or 0) * item.quantity
        for item in sorted_items
        if item.status == "matched" and item.unit_price_kopecks is not None
    )
    return sorted_items, counts, total_kopecks


def _total_is_final(workflow_status: str, counts: Counter[str]) -> bool:
    return workflow_status in FINAL_TOTAL_WORKFLOW_STATUSES and counts.get("pending", 0) == 0


def _invoice_out(order: Order) -> InvoiceOut:
    invoice = current_invoice(order)
    return InvoiceOut(
        number=invoice.number,
        revision=invoice.revision,
        filename=invoice.filename,
        download_url=f"/api/orders/{order.number}/invoice",
        is_training=invoice.is_training,
        note=invoice.note,
        created_at=_as_utc(invoice.created_at),
    )


def order_to_dto(order: Order) -> OrderOut:
    sorted_items, counts, total_kopecks = _totals(order)
    rows: list[OrderItemOut] = []
    for item in sorted_items:
        line_total = None
        if item.status == "matched" and item.unit_price_kopecks is not None:
            line_total = item.unit_price_kopecks * item.quantity
        rows.append(
            OrderItemOut(
                position=item.position,
                client_name=item.client_name,
                supplier_name=item.supplier_name,
                supplier_sku=item.supplier_sku,
                quantity=item.quantity,
                unit=item.unit,
                unit_price_kopecks=item.unit_price_kopecks,
                line_total_kopecks=line_total,
                shipping_eta=item.shipping_eta,
                status=item.status,
                image_url=f"/images/products/{item.image_key}.webp",
            )
        )

    return OrderOut(
        number=order.number,
        created_at=_as_utc(order.created_at),
        workflow_status=order.workflow_status,
        payment_status=order.payment_status,
        offer_revision=order.offer_revision,
        total_count=len(sorted_items),
        matched_count=counts.get("matched", 0),
        pending_count=counts.get("pending", 0),
        not_offered_count=counts.get("not_offered", 0),
        removed_count=counts.get("removed", 0),
        total_kopecks=total_kopecks,
        total_is_final=_total_is_final(order.workflow_status, counts),
        can_edit=can_edit_order(order.workflow_status, order.payment_status),
        can_demo_pay=can_demo_pay(order.workflow_status, order.payment_status),
        payer=PayerOut(
            name=order.payer_name,
            inn=order.payer_inn,
            kpp=order.payer_kpp,
            address=order.payer_address,
            email=order.payer_email,
            is_fictional=order.payer_is_fictional,
            note=order.payer_note,
        ),
        invoice=_invoice_out(order),
        items=rows,
    )


def order_to_summary(order: Order) -> OrderSummaryOut:
    sorted_items, counts, total_kopecks = _totals(order)
    preview = [
        OrderPreviewItemOut(
            position=item.position,
            client_name=item.client_name,
            image_url=f"/images/products/{item.image_key}.webp",
        )
        for item in sorted_items[:5]
    ]
    return OrderSummaryOut(
        number=order.number,
        created_at=_as_utc(order.created_at),
        workflow_status=order.workflow_status,
        payment_status=order.payment_status,
        total_count=len(sorted_items),
        matched_count=counts.get("matched", 0),
        pending_count=counts.get("pending", 0),
        not_offered_count=counts.get("not_offered", 0),
        removed_count=counts.get("removed", 0),
        total_kopecks=total_kopecks,
        total_is_final=_total_is_final(order.workflow_status, counts),
        preview_items=preview,
        invoice=_invoice_out(order),
    )


def apply_order_edit(db: Session, order: Order, payload: EditOrderIn, settings: Settings) -> Order:
    if not can_edit_order(order.workflow_status, order.payment_status):
        raise OrderConflictError(
            "Изменять заказ можно только в статусе «Предложение готово» до начала оплаты."
        )
    if payload.expected_revision != order.offer_revision:
        raise OrderConflictError("Заказ уже изменился. Обновите страницу и попробуйте снова.")

    editable_items = [
        item
        for item in order.items
        if item.unit_price_kopecks is not None and item.status in EDITABLE_ITEM_STATUSES
    ]
    editable_by_position = {item.position: item for item in editable_items}
    submitted_positions = {item.position for item in payload.items}
    if submitted_positions != set(editable_by_position):
        raise OrderValidationError("Передайте все оценённые позиции заказа и только их.")

    if not any(entry.included for entry in payload.items):
        raise OrderValidationError("В заказе должна остаться хотя бы одна оценённая позиция.")

    changed = False
    for entry in payload.items:
        item = editable_by_position[entry.position]
        new_status = "matched" if entry.included else "removed"
        if item.quantity != entry.quantity or item.status != new_status:
            changed = True
        item.quantity = entry.quantity
        item.status = new_status

    if not changed:
        return order

    # A buyer-requested change returns the request to sourcing so the manager
    # can check availability and form a new proposal.
    order.workflow_status = "sourcing"
    if order.payment_status == "failed":
        order.payment_status = "unpaid"
    order.offer_revision += 1
    order.updated_at = utcnow()
    revision = order.offer_revision
    db.flush()

    try:
        generated = generate_revised_invoice(order, revision, settings)
        order.invoices.append(generated)
        db.commit()
    except Exception as exc:
        db.rollback()
        generated_path = settings.data_dir / f"invoices/{order.id}/revision-{revision}.pdf"
        generated_path.unlink(missing_ok=True)
        raise InvoiceError("Не удалось сформировать новую редакцию счёта. Попробуйте ещё раз.") from exc

    db.refresh(order)
    return order


def demo_pay_order(db: Session, order: Order, expected_revision: int) -> Order:
    if expected_revision != order.offer_revision:
        raise OrderConflictError("Заказ уже изменился. Обновите страницу и попробуйте снова.")
    if not can_demo_pay(order.workflow_status, order.payment_status):
        raise OrderConflictError("Демо-оплата доступна только для готового неоплаченного предложения.")
    order.workflow_status = "processing"
    order.payment_status = "paid"
    order.updated_at = utcnow()
    db.commit()
    db.refresh(order)
    return order
