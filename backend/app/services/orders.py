from __future__ import annotations

import shutil
from collections import Counter
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import Settings
from app.domain.scenarios import get_scenario
from app.domain.workflow import can_demo_pay, can_edit_order
from app.errors import InvoiceError, OrderConflictError, OrderNotFoundError, OrderValidationError
from app.models import DemoSession, Invoice, Order, OrderItem, utcnow
from app.schemas import (
    EditOrderIn,
    InvoiceOut,
    OrderItemOut,
    OrderOut,
    PayerOut,
)
from app.services.invoices import SEED_STORAGE_KEY, generate_revised_invoice, resolve_invoice_path
from app.services.seed import SeedOrder, load_seed

EDITABLE_ITEM_STATUSES = frozenset({"matched", "removed"})


def _initial_invoice(seed: SeedOrder, order: Order | None = None) -> Invoice:
    invoice = Invoice(
        revision=0,
        number=seed.invoice.number,
        filename=seed.invoice.filename,
        storage_key=SEED_STORAGE_KEY,
        is_training=seed.invoice.is_training,
        note=seed.invoice.note,
    )
    if order is not None:
        invoice.order = order
    return invoice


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


def build_order_from_seed(seed: SeedOrder, session_id: str, scenario_key: str = "sourcing") -> Order:
    order = Order(
        session_id=session_id,
        number=seed.number,
        workflow_status="sourcing",
        payment_status=seed.payment_status,
        offer_revision=0,
        demo_scenario=scenario_key,
        currency=seed.currency,
        payer_name=seed.payer.name,
        payer_inn=seed.payer.inn,
        payer_kpp=seed.payer.kpp,
        payer_address=seed.payer.address,
        payer_email=seed.payer.email,
        payer_is_fictional=seed.payer.is_fictional,
        payer_note=seed.payer.note,
    )
    for seed_item in seed.items:
        order.items.append(_new_item(seed_item, order))
    order.invoices.append(_initial_invoice(seed))
    return order


def get_or_create_order(db: Session, session_id: str, number: str, settings: Settings) -> Order:
    """Return the current browser session order, making a fresh sandbox copy once."""
    session_row = db.get(DemoSession, session_id)
    order = db.scalar(select(Order).where(Order.session_id == session_id))
    if order is not None:
        if order.number != number:
            raise OrderNotFoundError("Заявка не найдена")
        if session_row is not None:
            session_row.last_seen_at = utcnow()
            db.commit()
        return order

    seed = load_seed(settings.seed_dir)
    if number != seed.number:
        raise OrderNotFoundError("Заявка не найдена")
    if session_row is None:
        session_row = DemoSession(id=session_id)
        db.add(session_row)
    order = build_order_from_seed(seed, session_id)
    db.add(order)
    db.commit()
    db.refresh(order)
    return order


def get_existing_order(db: Session, session_id: str, number: str) -> Order:
    order = db.scalar(select(Order).where(Order.session_id == session_id, Order.number == number))
    if order is None:
        raise OrderNotFoundError("Заявка не найдена")
    return order


def current_invoice(order: Order) -> Invoice:
    if not order.invoices:
        raise InvoiceError("У заявки нет счёта")
    return max(order.invoices, key=lambda invoice: invoice.revision)


def invoice_path_for_order(order: Order, settings: Settings) -> Path:
    return resolve_invoice_path(current_invoice(order), settings)


def order_to_dto(order: Order) -> OrderOut:
    sorted_items = sorted(order.items, key=lambda item: item.position)
    counts = Counter(item.status for item in sorted_items)
    total_kopecks = 0
    rows: list[OrderItemOut] = []
    for item in sorted_items:
        line_total = None
        if item.status == "matched" and item.unit_price_kopecks is not None:
            line_total = item.unit_price_kopecks * item.quantity
            total_kopecks += line_total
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

    invoice = current_invoice(order)
    return OrderOut(
        number=order.number,
        workflow_status=order.workflow_status,
        payment_status=order.payment_status,
        offer_revision=order.offer_revision,
        demo_scenario=order.demo_scenario,
        total_count=len(sorted_items),
        matched_count=counts.get("matched", 0),
        pending_count=counts.get("pending", 0),
        not_offered_count=counts.get("not_offered", 0),
        removed_count=counts.get("removed", 0),
        total_kopecks=total_kopecks,
        total_is_final=counts.get("pending", 0) == 0 and order.workflow_status != "cancelled",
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
        invoice=InvoiceOut(
            number=invoice.number,
            revision=invoice.revision,
            filename=invoice.filename,
            download_url=f"/api/orders/{order.number}/invoice",
            is_training=invoice.is_training,
            note=invoice.note,
        ),
        items=rows,
    )


def _clear_generated_invoices(order: Order, settings: Settings) -> None:
    directory = settings.data_dir / "invoices" / str(order.id)
    if directory.exists():
        shutil.rmtree(directory, ignore_errors=True)


def apply_scenario(db: Session, order: Order, key: str, settings: Settings) -> Order:
    scenario = get_scenario(key)
    if scenario is None:
        raise OrderValidationError(f"Неизвестный демо-сценарий: {key}")
    seed = load_seed(settings.seed_dir)

    _clear_generated_invoices(order, settings)
    order.items.clear()
    order.invoices.clear()
    db.flush()

    order.workflow_status = scenario.workflow_status
    order.payment_status = scenario.payment_status
    order.offer_revision = 0
    order.demo_scenario = scenario.key
    order.updated_at = utcnow()
    for seed_item in seed.items:
        status = seed_item.status
        if seed_item.position == 10:
            status = scenario.item_10_status
        order.items.append(_new_item(seed_item, order, status=status))
    order.invoices.append(_initial_invoice(seed))
    db.commit()
    db.refresh(order)
    return order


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

    order.offer_revision += 1
    order.demo_scenario = None
    order.updated_at = utcnow()
    revision = order.offer_revision
    db.flush()

    try:
        generated = generate_revised_invoice(order, revision, settings)
        generated.order = order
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
    order.demo_scenario = None
    order.updated_at = utcnow()
    db.commit()
    db.refresh(order)
    return order
