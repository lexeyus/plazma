from __future__ import annotations

import pytest

from tests.helpers import order_in_state, read_order, read_orders


def _cancel(client, order):
    return client.post(
        f"/api/orders/{order['number']}/cancel",
        json={"expectedRevision": order["offerRevision"]},
    )


@pytest.mark.parametrize(
    "state_key", ["sourcing", "clarification", "offer_ready", "payment_processing", "processing"]
)
def test_customer_can_cancel_before_shipping(client, state_key: str) -> None:
    order = order_in_state(client, state_key)
    assert order["canCancel"] is True
    original_invoice = order["invoice"]
    original_payment = order["paymentStatus"]

    response = _cancel(client, order)
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["workflowStatus"] == "cancelled"
    assert data["offerRevision"] == order["offerRevision"]
    if original_payment == "paid":
        assert data["paymentStatus"] == "refunded"
    else:
        assert data["paymentStatus"] == original_payment
    assert data["invoice"] == original_invoice
    assert data["canCancel"] is False
    assert data["canEdit"] is False
    assert data["canDemoPay"] is False

    if original_invoice is not None:
        assert client.get(original_invoice["downloadUrl"]).status_code == 200
    else:
        assert client.get(f"/api/orders/{order['number']}/invoice").status_code == 404

    assert read_order(client, order["number"])["workflowStatus"] == "cancelled"
    summary = next(item for item in read_orders(client) if item["number"] == order["number"])
    assert summary["workflowStatus"] == "cancelled"
    assert summary["paymentStatus"] == data["paymentStatus"]
    assert summary["invoice"] == original_invoice
    assert _cancel(client, data).status_code == 409


@pytest.mark.parametrize("state_key", ["shipped", "completed", "cancelled"])
def test_cannot_cancel_at_or_after_shipping(client, state_key: str) -> None:
    order = order_in_state(client, state_key)
    assert order["canCancel"] is False

    response = _cancel(client, order)
    assert response.status_code == 409
    assert "нельзя отменить" in response.json()["detail"]
    assert read_order(client, order["number"])["workflowStatus"] == order["workflowStatus"]


def test_cancel_rejects_stale_revision(client) -> None:
    order = order_in_state(client, "offer_ready")
    response = client.post(
        f"/api/orders/{order['number']}/cancel",
        json={"expectedRevision": order["offerRevision"] + 1},
    )
    assert response.status_code == 409
    assert "уже изменился" in response.json()["detail"]
    assert read_order(client, order["number"])["workflowStatus"] == "offer_ready"


def test_cancel_requires_expected_revision(client) -> None:
    order = order_in_state(client, "sourcing")
    response = client.post(f"/api/orders/{order['number']}/cancel", json={})
    assert response.status_code == 422
    assert read_order(client, order["number"])["workflowStatus"] == "sourcing"
