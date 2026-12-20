from __future__ import annotations

from datetime import UTC, datetime
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.config import Settings
from app.models import Invoice, Order

FONT_DIR = Path(__file__).resolve().parents[1] / "assets" / "fonts"
FONT = "DejaVuSans"
FONT_BOLD = "DejaVuSans-Bold"
SEED_STORAGE_KEY = "seed:invoice-demo.pdf"

PAYMENT_LABELS = {
    "unpaid": "не оплачено",
    "processing": "платёж обрабатывается",
    "paid": "оплачено",
    "failed": "ошибка оплаты",
    "refunded": "возврат",
}

_FONTS_REGISTERED = False


def _register_fonts() -> None:
    global _FONTS_REGISTERED
    if _FONTS_REGISTERED:
        return
    pdfmetrics.registerFont(TTFont(FONT, str(FONT_DIR / "DejaVuSans.ttf")))
    pdfmetrics.registerFont(TTFont(FONT_BOLD, str(FONT_DIR / "DejaVuSans-Bold.ttf")))
    pdfmetrics.registerFontFamily(FONT, normal=FONT, bold=FONT_BOLD, italic=FONT, boldItalic=FONT_BOLD)
    _FONTS_REGISTERED = True


def _money(kopecks: int) -> str:
    whole, fraction = divmod(kopecks, 100)
    rouble = f"{whole:,}".replace(",", " ")
    return f"{rouble},{fraction:02d}"


def _p(text: str, style: ParagraphStyle) -> Paragraph:
    return Paragraph(text, style)


def resolve_invoice_path(invoice: Invoice, settings: Settings) -> Path:
    if invoice.storage_key == SEED_STORAGE_KEY:
        return settings.seed_dir / "invoice-demo.pdf"
    return settings.data_dir / invoice.storage_key


def generate_revised_invoice(
    order: Order,
    revision: int,
    settings: Settings,
    *,
    invoice_number: str | None = None,
    issued_at: datetime | None = None,
) -> Invoice:
    """Create a new training invoice PDF for the current order state."""
    _register_fonts()
    previous = max(order.invoices, key=lambda item: item.revision) if order.invoices else None
    number = invoice_number or (previous.number if previous else f"DEMO-{order.number}")
    note = previous.note if previous else "Учебный счёт. Не для реальных платежей."
    issued_at = issued_at or datetime.now(UTC)
    safe_number = number.replace("/", "-").replace(" ", "-")
    filename = f"invoice-{safe_number}-r{revision}.pdf"
    storage_key = f"invoices/{order.id}/revision-{revision}.pdf"
    destination = settings.data_dir / storage_key
    destination.parent.mkdir(parents=True, exist_ok=True)

    invoice_data = {
        "order_number": escape(order.number),
        "invoice_number": escape(number),
        "revision": revision,
    }
    payer_name = escape(order.payer_name)
    payer_inn = escape(order.payer_inn)
    payer_kpp = escape(order.payer_kpp)
    payer_address = escape(order.payer_address)
    payer_email = escape(order.payer_email)

    title_style = ParagraphStyle(
        "TrainingTitle", fontName=FONT_BOLD, fontSize=22, leading=26, textColor=colors.HexColor("#0B1F3A")
    )
    subtitle_style = ParagraphStyle(
        "TrainingSubtitle", fontName=FONT, fontSize=10, leading=14, textColor=colors.HexColor("#526174")
    )
    body_style = ParagraphStyle(
        "TrainingBody", fontName=FONT, fontSize=9.5, leading=13, textColor=colors.HexColor("#172B4D")
    )
    small_style = ParagraphStyle(
        "TrainingSmall", fontName=FONT, fontSize=8, leading=11, textColor=colors.HexColor("#526174")
    )
    cell_style = ParagraphStyle(
        "TrainingCell", fontName=FONT, fontSize=8.5, leading=11, textColor=colors.HexColor("#172B4D")
    )
    header_style = ParagraphStyle(
        "TrainingCellHeader", fontName=FONT_BOLD, fontSize=8.5, leading=11, textColor=colors.white
    )
    total_style = ParagraphStyle(
        "TrainingTotal", fontName=FONT_BOLD, fontSize=14, leading=18, textColor=colors.HexColor("#0B1F3A")
    )

    story: list[object] = []
    story.append(_p("УЧЕБНЫЙ СЧЁТ", title_style))
    revision_suffix = f" · ИЗМЕНЕНИЕ №{revision}" if revision else ""
    story.append(
        _p(
            f"{invoice_data['invoice_number']} / Заявка №{invoice_data['order_number']}{revision_suffix}",
            subtitle_style,
        )
    )
    story.append(Spacer(1, 5))
    story.append(_p("ВЫМЫШЛЕННЫЕ ДАННЫЕ. НЕ ДЛЯ РЕАЛЬНЫХ ПЛАТЕЖЕЙ.", subtitle_style))
    story.append(Spacer(1, 14))
    story.append(Spacer(1, 4))
    story.append(
        _p(
            "Поставщик: ООО Учебный поставщик (вымышленная организация).",
            body_style,
        )
    )
    story.append(
        _p(
            f"Плательщик: {payer_name}",
            body_style,
        )
    )
    story.append(_p(f"ИНН {payer_inn} / КПП {payer_kpp}", body_style))
    story.append(_p(f"{payer_address} / {payer_email}", body_style))
    story.append(_p("Банковские реквизиты не указаны: документ учебный.", body_style))
    story.append(Spacer(1, 14))

    rows: list[list[object]] = [
        [
            _p("№", header_style),
            _p("Товар поставщика", header_style),
            _p("Кол-во", header_style),
            _p("Цена, руб.", header_style),
            _p("Сумма, руб.", header_style),
        ]
    ]
    matched = [item for item in order.items if item.status == "matched"]
    for item in matched:
        price = item.unit_price_kopecks or 0
        rows.append(
            [
                _p(str(item.position), cell_style),
                _p(escape(item.supplier_name or item.client_name), cell_style),
                _p(f"{item.quantity} {escape(item.unit)}", cell_style),
                _p(_money(price), cell_style),
                _p(_money(price * item.quantity), cell_style),
            ]
        )

    table = Table(rows, colWidths=[12 * mm, 75 * mm, 19 * mm, 28 * mm, 31 * mm], repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1D7AFC")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ALIGN", (0, 1), (0, -1), "RIGHT"),
                ("ALIGN", (2, 1), (-1, -1), "RIGHT"),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("LINEBELOW", (0, 0), (-1, 0), 0.5, colors.HexColor("#1D7AFC")),
                ("LINEBELOW", (0, 1), (-1, -1), 0.25, colors.HexColor("#D8E2EF")),
            ]
        )
    )
    story.append(table)
    story.append(Spacer(1, 10))

    total_kopecks = sum((item.unit_price_kopecks or 0) * item.quantity for item in matched)
    story.append(_p(f"Итого к оплате: {_money(total_kopecks)} руб.", total_style))
    story.append(_p("Учебная сумма; отдельное начисление НДС не предусмотрено.", small_style))
    story.append(Spacer(1, 6))

    excluded_notes: list[str] = []
    for item in order.items:
        if item.status == "matched":
            continue
        name = escape(item.client_name)
        prefix = f"Позиция {item.position}: {name}, {item.quantity} {escape(item.unit)}"
        if item.status == "pending":
            tail = "ожидает подбора, в счёт и итог не включена."
        elif item.status == "not_offered":
            tail = "не вошла в предложение, в счёт и итог не включена."
        elif item.status == "removed":
            tail = "исключена покупателем, в счёт и итог не включена."
        else:
            tail = "не включена в счёт."
        excluded_notes.append(f"{prefix} — {tail}")
    if excluded_notes:
        for note_line in excluded_notes:
            story.append(_p(note_line, small_style))
        story.append(Spacer(1, 5))

    story.append(
        _p(
            "В счёт включены только подобранные позиции. Сроки отгрузки по каждой позиции "
            "приведены в заказе.",
            small_style,
        )
    )
    story.append(
        _p(
            f"Статус оплаты: {PAYMENT_LABELS.get(order.payment_status, order.payment_status)}.",
            small_style,
        )
    )
    story.append(Spacer(1, 8))
    generated_date = issued_at.strftime("%d.%m.%Y")
    reason = "по изменённому заказу" if revision else "по заказу"
    story.append(
        _p(
            f"Документ сформирован автоматически {reason} · {generated_date} · Редакция {revision}",
            small_style,
        )
    )

    def draw_footer(canvas, doc) -> None:  # type: ignore[no-untyped-def]
        canvas.saveState()
        canvas.setFont(FONT, 8)
        canvas.setFillColor(colors.HexColor("#526174"))
        canvas.drawString(36, 22, "Учебный документ / Вымышленные реквизиты / Не для реальных платежей")
        canvas.drawRightString(A4[0] - 36, 22, f"стр. {doc.page}")
        canvas.restoreState()

    document = SimpleDocTemplate(
        str(destination),
        pagesize=A4,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36,
        title=f"Учебный счёт {number} · изменение {revision}",
        author="Учебные материалы",
    )
    document.build(story, onFirstPage=draw_footer, onLaterPages=draw_footer)

    return Invoice(
        revision=revision,
        number=number,
        filename=filename,
        storage_key=storage_key,
        is_training=True,
        note=note,
        created_at=issued_at,
    )
