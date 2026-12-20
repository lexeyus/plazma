from __future__ import annotations

from sqlalchemy import select

from app.models import Order
from tests.helpers import make_edit_payload, order_in_state, read_order, read_orders


def _all_offered(order: dict) -> dict:
    payload = make_edit_payload(order)
    payload["items"] = [{**entry, "included": True} for entry in payload["items"]]
    return payload


def test_edit_is_forbidden_in_sourcing(client) -> None:
    order = read_order(client)
    payload = make_edit_payload(order, {1: {"quantity": 10}})
    response = client.patch("/api/orders/853933/items", json=payload)
    assert response.status_code == 409


def test_edit_moves_offer_back_to_sourcing(client) -> None:
    offer = order_in_state(client, "offer_ready")
    number = offer["number"]
    assert offer["canEdit"] is True
    assert offer["items"][9]["status"] == "not_offered"

    payload = make_edit_payload(offer, {1: {"quantity": 10}})
    response = client.patch(f"/api/orders/{number}/items", json=payload)
    assert response.status_code == 200, response.text
    edited = response.json()
    assert edited["offerRevision"] == 1
    assert edited["workflowStatus"] == "sourcing"
    assert edited["paymentStatus"] == "unpaid"
    assert "demoScenario" not in edited
    assert edited["items"][0]["quantity"] == 10
    assert edited["items"][0]["lineTotalKopecks"] == 2_038_000
    assert edited["totalKopecks"] == 13_586_200
    assert edited["totalIsFinal"] is False
    assert edited["canEdit"] is False
    assert edited["canDemoPay"] is False
    assert edited["invoice"]["revision"] == 1
    assert edited["invoice"]["filename"].endswith("-r1.pdf")

    fresh = read_order(client, number)
    assert fresh["workflowStatus"] == "sourcing"
    assert fresh["offerRevision"] == 1
    assert fresh["totalKopecks"] == 13_586_200
    assert fresh["items"][0]["quantity"] == 10

    summary = next(item for item in read_orders(client) if item["number"] == number)
    assert summary["workflowStatus"] == "sourcing"
    assert summary["totalKopecks"] == 13_586_200
    assert summary["invoice"]["revision"] == 1

    retry = client.patch(
        f"/api/orders/{number}/items",
        json=make_edit_payload(fresh, {1: {"quantity": 11}}),
    )
    assert retry.status_code == 409
    pay = client.post(f"/api/orders/{number}/demo-pay", json={"expectedRevision": 1})
    assert pay.status_code == 409


def test_edit_can_remove_a_line(client) -> None:
    offer = order_in_state(client, "offer_ready")
    removed = client.patch(
        f"/api/orders/{offer['number']}/items",
        json=make_edit_payload(offer, {1: {"included": False}}),
    )
    assert removed.status_code == 200, removed.text
    data = removed.json()
    assert data["workflowStatus"] == "sourcing"
    assert data["matchedCount"] == 8
    assert data["removedCount"] == 1
    assert data["items"][0]["status"] == "removed"
    assert data["items"][0]["lineTotalKopecks"] is None
    assert data["items"][0]["unitPriceKopecks"] == 203_800
    assert data["totalKopecks"] == 13_178_600 - 1_630_400
    assert data["canEdit"] is False
    assert data["invoice"]["revision"] == 1


def test_failed_payment_is_reset_when_edit_is_saved(client, app) -> None:
    offer = order_in_state(client, "offer_ready")
    with app.state.session_factory() as db:
        row = db.scalar(select(Order).where(Order.number == offer["number"]))
        assert row is not None
        row.payment_status = "failed"
        db.commit()
    failed = read_order(client, offer["number"])
    assert failed["canEdit"] is True
    changed = client.patch(
        f"/api/orders/{offer['number']}/items",
        json=make_edit_payload(failed, {1: {"quantity": 10}}),
    )
    assert changed.status_code == 200, changed.text
    assert changed.json()["paymentStatus"] == "unpaid"


def test_client_cannot_set_prices_or_include_unpriced_item(client) -> None:
    offer = order_in_state(client, "offer_ready")
    number = offer["number"]
    tampered = make_edit_payload(offer, {1: {"quantity": 10}})
    tampered["items"][0]["unitPriceKopecks"] = 1
    response = client.patch(f"/api/orders/{number}/items", json=tampered)
    assert response.status_code == 422

    with_pending = _all_offered(offer)
    with_pending["items"].append({"position": 10, "quantity": 4, "included": True})
    response = client.patch(f"/api/orders/{number}/items", json=with_pending)
    assert response.status_code == 422
    assert read_order(client, number)["totalKopecks"] == 13_178_600


def test_empty_order_and_invalid_quantities_are_rejected(client) -> None:
    offer = order_in_state(client, "offer_ready")
    number = offer["number"]
    empty = make_edit_payload(offer)
    for entry in empty["items"]:
        entry["included"] = False
    response = client.patch(f"/api/orders/{number}/items", json=empty)
    assert response.status_code == 422
    assert "хотя бы одна" in response.json()["detail"]

    for quantity in (0, 1000, 2.5):
        payload = make_edit_payload(offer, {1: {"quantity": quantity}})
        response = client.patch(f"/api/orders/{number}/items", json=payload)
        assert response.status_code == 422, (quantity, response.text)


def test_missing_line_and_duplicate_positions_are_rejected(client) -> None:
    offer = order_in_state(client, "offer_ready")
    number = offer["number"]
    missing = make_edit_payload(offer, {1: {"quantity": 10}})
    missing["items"] = missing["items"][1:]
    assert client.patch(f"/api/orders/{number}/items", json=missing).status_code == 422

    duplicate = make_edit_payload(offer, {1: {"quantity": 10}})
    duplicate["items"].append(dict(duplicate["items"][0]))
    assert client.patch(f"/api/orders/{number}/items", json=duplicate).status_code == 422


def test_stale_revision_is_conflict(client) -> None:
    offer = order_in_state(client, "offer_ready")
    number = offer["number"]
    stale_payload = make_edit_payload(offer, {1: {"quantity": 10}})
    stale_payload["expectedRevision"] = 99
    stale = client.patch(f"/api/orders/{number}/items", json=stale_payload)
    assert stale.status_code == 409
    assert "уже изменился" in stale.json()["detail"]
    assert read_order(client, number)["offerRevision"] == 0

    first = client.patch(
        f"/api/orders/{number}/items",
        json=make_edit_payload(offer, {1: {"quantity": 10}}),
    )
    assert first.status_code == 200
    stale_after_edit = client.patch(
        f"/api/orders/{number}/items",
        json=make_edit_payload(offer, {1: {"quantity": 9}}),
    )
    assert stale_after_edit.status_code == 409
    assert read_order(client, number)["items"][0]["quantity"] == 10


def test_noop_edit_keeps_offer_ready(client) -> None:
    offer = order_in_state(client, "offer_ready")
    response = client.patch(
        f"/api/orders/{offer['number']}/items",
        json=make_edit_payload(offer),
    )
    assert response.status_code == 200
    data = response.json()
    assert data["workflowStatus"] == "offer_ready"
    assert data["offerRevision"] == 0
    assert data["invoice"]["revision"] == 0
    assert data["canEdit"] is True
