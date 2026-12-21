from fastapi import APIRouter, Depends
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_session_id, get_settings_dep
from app.config import Settings
from app.errors import InvoiceError, InvoiceUnavailableError
from app.schemas import (
    CancelOrderIn,
    ConfirmClarificationIn,
    DemoPayIn,
    EditOrderIn,
    OrderOut,
    OrderSummaryOut,
)
from app.services.invoices import resolve_invoice_path
from app.services.orders import (
    apply_order_edit,
    available_invoice,
    cancel_order,
    confirm_clarification,
    demo_pay_order,
    get_session_order,
    get_session_orders,
    order_to_dto,
    order_to_summary,
)

router = APIRouter(prefix="/api/orders", tags=["orders"])


@router.get("", response_model=list[OrderSummaryOut])
def list_orders(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    session_id: str = Depends(get_session_id),
) -> list[OrderSummaryOut]:
    return [order_to_summary(order) for order in get_session_orders(db, session_id, settings)]


@router.get("/{number}", response_model=OrderOut)
def read_order(
    number: str,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    session_id: str = Depends(get_session_id),
) -> OrderOut:
    order = get_session_order(db, session_id, number, settings)
    return order_to_dto(order)


@router.patch("/{number}/items", response_model=OrderOut)
def edit_order_items(
    number: str,
    payload: EditOrderIn,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    session_id: str = Depends(get_session_id),
) -> OrderOut:
    order = get_session_order(db, session_id, number, settings)
    return order_to_dto(apply_order_edit(db, order, payload, settings))


@router.post("/{number}/cancel", response_model=OrderOut)
def cancel_order_request(
    number: str,
    payload: CancelOrderIn,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    session_id: str = Depends(get_session_id),
) -> OrderOut:
    order = get_session_order(db, session_id, number, settings)
    return order_to_dto(cancel_order(db, order, payload))


@router.post("/{number}/demo-pay", response_model=OrderOut)
def demo_pay(
    number: str,
    payload: DemoPayIn,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    session_id: str = Depends(get_session_id),
) -> OrderOut:
    order = get_session_order(db, session_id, number, settings)
    return order_to_dto(demo_pay_order(db, order, payload.expected_revision))


@router.post("/{number}/clarification/confirm", response_model=OrderOut)
def confirm_order_clarification(
    number: str,
    payload: ConfirmClarificationIn,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    session_id: str = Depends(get_session_id),
) -> OrderOut:
    order = get_session_order(db, session_id, number, settings)
    return order_to_dto(confirm_clarification(db, order, payload, settings))


@router.get("/{number}/invoice")
def download_invoice(
    number: str,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings_dep),
    session_id: str = Depends(get_session_id),
) -> FileResponse:
    order = get_session_order(db, session_id, number, settings)
    invoice = available_invoice(order)
    if invoice is None:
        raise InvoiceUnavailableError("Счёт появится после того, как предложение будет готово.")
    path = resolve_invoice_path(invoice, settings)
    if not path.is_file():
        raise InvoiceError("Файл счёта не найден. Обновите страницу и попробуйте снова.")
    return FileResponse(
        path=path,
        media_type="application/pdf",
        filename=invoice.filename,
        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
    )
