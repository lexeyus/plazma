from __future__ import annotations

from uuid import uuid4

from tests.helpers import clarification_choices, make_edit_payload, order_in_state, read_orders


def test_reset_returns_current_session_to_original_dataset(client) -> None:
    before = read_orders(client)
    offer = order_in_state(client, "offer_ready")
    changed = client.patch(
        f"/api/orders/{offer['number']}/items",
        json=make_edit_payload(offer, {1: {"quantity": 10}}),
    )
    assert changed.status_code == 200, changed.text

    response = client.post("/api/demo/reset")
    assert response.status_code == 200, response.text
    assert response.json() == {"ok": True}
    assert read_orders(client) == before


def test_reset_discards_confirmed_clarification_and_other_sessions_stay_untouched(client) -> None:
    other_headers = {"X-Demo-Session": str(uuid4())}
    other_response = client.get("/api/orders", headers=other_headers)
    assert other_response.status_code == 200
    other_before = other_response.json()

    clarification = order_in_state(client, "clarification")
    confirmed = client.post(
        f"/api/orders/{clarification['number']}/clarification/confirm",
        json=clarification_choices(clarification, {3: 0, 4: 0}),
    )
    assert confirmed.status_code == 200, confirmed.text

    assert client.post("/api/demo/reset").status_code == 200
    restored = next(item for item in read_orders(client) if item["number"] == clarification["number"])
    assert restored["workflowStatus"] == "clarification"
    assert restored["clarificationCount"] == 2
    assert restored["invoice"] is None
    assert client.get("/api/orders", headers=other_headers).json() == other_before
