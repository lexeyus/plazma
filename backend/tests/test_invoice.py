from __future__ import annotations

import hashlib
import io

from pypdf import PdfReader

from app.config import DEFAULT_SEED_DIR
from tests.helpers import make_edit_payload, order_in_state, read_order


def _extract_pdf_text(content: bytes) -> str:
    reader = PdfReader(io.BytesIO(content))
    return "\n".join(page.extract_text() or "" for page in reader.pages)


def test_initial_invoice_is_original_pdf(client) -> None:
    read_order(client)
    response = client.get("/api/orders/853933/invoice")
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/pdf")
    assert "attachment" in response.headers["content-disposition"]
    assert "invoice-demo.pdf" in response.headers["content-disposition"]
    assert response.headers["cache-control"] == "no-store"
    original = (DEFAULT_SEED_DIR / "invoice-demo.pdf").read_bytes()
    assert response.content == original
    assert hashlib.sha256(response.content).hexdigest() == hashlib.sha256(original).hexdigest()


def test_derived_orders_have_their_own_invoices(client) -> None:
    orders = client.get("/api/orders").json()
    derived = next(item for item in orders if item["number"] == "853932")
    assert derived["invoice"]["number"] == "DEMO-853932"
    response = client.get(derived["invoice"]["downloadUrl"])
    assert response.status_code == 200
    assert response.content.startswith(b"%PDF-")
    text = _extract_pdf_text(response.content)
    assert "DEMO-853932" in text
    assert "853932" in text
    original = (DEFAULT_SEED_DIR / "invoice-demo.pdf").read_bytes()
    assert response.content != original


def test_edited_invoice_contains_new_quantity_and_total(client) -> None:
    offer = order_in_state(client, "offer_ready")
    edited = client.patch(
        f"/api/orders/{offer['number']}/items",
        json=make_edit_payload(offer, {1: {"quantity": 10}}),
    )
    assert edited.status_code == 200, edited.text
    invoice = edited.json()["invoice"]
    assert invoice["revision"] == 1
    response = client.get(invoice["downloadUrl"])
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/pdf")
    assert invoice["filename"] in response.headers["content-disposition"]
    original = (DEFAULT_SEED_DIR / "invoice-demo.pdf").read_bytes()
    assert response.content != original
    assert response.content.startswith(b"%PDF-")
    text = _extract_pdf_text(response.content)
    assert "ИЗМЕНЕНИЕ №1" in text
    assert "135 862,00" in text
    assert "Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм" in text
    assert "не вошла в предложение" in text
    assert "не для реальных платежей" in text.lower() or "НЕ ДЛЯ РЕАЛЬНЫХ ПЛАТЕЖЕЙ" in text


def test_edited_invoice_reflects_removed_line(client) -> None:
    offer = order_in_state(client, "offer_ready")
    edited = client.patch(
        f"/api/orders/{offer['number']}/items",
        json=make_edit_payload(offer, {1: {"included": False}}),
    )
    assert edited.status_code == 200, edited.text
    content = client.get(f"/api/orders/{offer['number']}/invoice").content
    text = _extract_pdf_text(content)
    assert "исключена покупателем" in text
    assert "1 630 400,00" not in text
    assert "131 786,00" not in text
    assert "115 482,00" in text


def test_invoice_404_for_unknown_order(client) -> None:
    response = client.get("/api/orders/000000/invoice")
    assert response.status_code == 404
