from __future__ import annotations

import io

from pypdf import PdfReader

from tests.helpers import make_edit_payload, order_in_state


def _extract_pdf_text(content: bytes) -> str:
    reader = PdfReader(io.BytesIO(content))
    return "\n".join(page.extract_text() or "" for page in reader.pages)


def test_no_invoice_before_offer_is_ready(client) -> None:
    for state_key in ("sourcing", "clarification"):
        order = order_in_state(client, state_key)
        assert order["invoice"] is None
        response = client.get(f"/api/orders/{order['number']}/invoice")
        assert response.status_code == 404
        assert "предложение" in response.json()["detail"]


def test_offer_ready_orders_have_their_own_invoices(client) -> None:
    offer = order_in_state(client, "offer_ready")
    invoice = offer["invoice"]
    assert invoice is not None
    assert invoice["number"] == f"DEMO-{offer['number']}"
    assert invoice["downloadUrl"] == f"/api/orders/{offer['number']}/invoice"
    response = client.get(invoice["downloadUrl"])
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/pdf")
    assert "attachment" in response.headers["content-disposition"]
    assert response.headers["cache-control"] == "no-store"
    assert response.content.startswith(b"%PDF-")
    text = _extract_pdf_text(response.content)
    assert f"DEMO-{offer['number']}" in text
    assert offer["number"] in text


def test_edit_hides_invoice_until_a_new_offer_is_ready(client) -> None:
    offer = order_in_state(client, "offer_ready")
    edited = client.patch(
        f"/api/orders/{offer['number']}/items",
        json=make_edit_payload(offer, {1: {"quantity": 10}}),
    )
    assert edited.status_code == 200, edited.text
    assert edited.json()["workflowStatus"] == "sourcing"
    assert edited.json()["invoice"] is None
    response = client.get(f"/api/orders/{offer['number']}/invoice")
    assert response.status_code == 404


def test_invoice_404_for_unknown_order(client) -> None:
    response = client.get("/api/orders/000000/invoice")
    assert response.status_code == 404
