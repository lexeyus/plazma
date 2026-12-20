from __future__ import annotations

from tests.helpers import apply_scenario, make_edit_payload, read_order


def _all_offered(order: dict) -> dict:
    payload = make_edit_payload(order)
    payload["items"] = [{**entry, "included": True} for entry in payload["items"]]
    return payload


def test_edit_is_forbidden_in_sourcing(client) -> None:
    order = read_order(client)
    payload = make_edit_payload(order, {1: {"quantity": 10}})
    response = client.patch("/api/orders/853933/items", json=payload)
    assert response.status_code == 409


def test_edit_changes_totals_revision_and_invoice(client) -> None:
    offer = apply_scenario(client, "offer_ready")
    assert offer["canEdit"] is True
    assert offer["items"][9]["status"] == "not_offered"
    assert offer["items"][9]["unitPriceKopecks"] is None

    payload = make_edit_payload(offer, {1: {"quantity": 10}})
    response = client.patch("/api/orders/853933/items", json=payload)
    assert response.status_code == 200, response.text
    edited = response.json()
    assert edited["offerRevision"] == 1
    assert edited["workflowStatus"] == "offer_ready"
    assert edited["paymentStatus"] == "unpaid"
    assert edited["demoScenario"] is None
    assert edited["items"][0]["quantity"] == 10
    assert edited["items"][0]["lineTotalKopecks"] == 2_038_000
    assert edited["totalKopecks"] == 13_586_200
    assert edited["totalIsFinal"] is True
    assert edited["invoice"]["revision"] == 1
    assert edited["invoice"]["filename"].endswith("-r1.pdf")
    assert edited["canEdit"] is True

    fresh = read_order(client)
    assert fresh["offerRevision"] == 1
    assert fresh["totalKopecks"] == 13_586_200
    assert fresh["items"][0]["quantity"] == 10


def test_edit_can_remove_and_restore_a_line(client) -> None:
    offer = apply_scenario(client, "offer_ready")
    removed = client.patch(
        "/api/orders/853933/items",
        json=make_edit_payload(offer, {1: {"included": False}}),
    )
    assert removed.status_code == 200, removed.text
    data = removed.json()
    assert data["matchedCount"] == 8
    assert data["removedCount"] == 1
    assert data["items"][0]["status"] == "removed"
    assert data["items"][0]["lineTotalKopecks"] is None
    assert data["items"][0]["unitPriceKopecks"] == 203_800
    assert data["totalKopecks"] == 13_178_600 - 1_630_400
    assert data["canEdit"] is True
    assert data["invoice"]["revision"] == 1

    restored = client.patch(
        "/api/orders/853933/items",
        json=make_edit_payload(data, {1: {"included": True}}),
    )
    assert restored.status_code == 200, restored.text
    restored_data = restored.json()
    assert restored_data["matchedCount"] == 9
    assert restored_data["removedCount"] == 0
    assert restored_data["totalKopecks"] == 13_178_600
    assert restored_data["offerRevision"] == 2


def test_client_cannot_set_prices_or_include_unpriced_item(client) -> None:
    offer = apply_scenario(client, "offer_ready")
    tampered = make_edit_payload(offer, {1: {"quantity": 10}})
    tampered["items"][0]["unitPriceKopecks"] = 1
    response = client.patch("/api/orders/853933/items", json=tampered)
    assert response.status_code == 422

    with_pending = _all_offered(offer)
    with_pending["items"].append({"position": 10, "quantity": 4, "included": True})
    response = client.patch("/api/orders/853933/items", json=with_pending)
    assert response.status_code == 422
    assert read_order(client)["totalKopecks"] == 13_178_600


def test_empty_order_and_invalid_quantities_are_rejected(client) -> None:
    offer = apply_scenario(client, "offer_ready")
    empty = make_edit_payload(offer)
    for entry in empty["items"]:
        entry["included"] = False
    response = client.patch("/api/orders/853933/items", json=empty)
    assert response.status_code == 422
    assert "хотя бы одна" in response.json()["detail"]

    for quantity in (0, 1000, 2.5):
        payload = make_edit_payload(offer, {1: {"quantity": quantity}})
        response = client.patch("/api/orders/853933/items", json=payload)
        assert response.status_code == 422, (quantity, response.text)


def test_missing_line_and_duplicate_positions_are_rejected(client) -> None:
    offer = apply_scenario(client, "offer_ready")
    missing = make_edit_payload(offer, {1: {"quantity": 10}})
    missing["items"] = missing["items"][1:]
    assert client.patch("/api/orders/853933/items", json=missing).status_code == 422

    duplicate = make_edit_payload(offer, {1: {"quantity": 10}})
    duplicate["items"].append(dict(duplicate["items"][0]))
    assert client.patch("/api/orders/853933/items", json=duplicate).status_code == 422


def test_stale_revision_is_conflict(client) -> None:
    offer = apply_scenario(client, "offer_ready")
    first = client.patch(
        "/api/orders/853933/items",
        json=make_edit_payload(offer, {1: {"quantity": 10}}),
    )
    assert first.status_code == 200
    stale = client.patch(
        "/api/orders/853933/items",
        json=make_edit_payload(offer, {1: {"quantity": 9}}),
    )
    assert stale.status_code == 409
    assert "уже изменился" in stale.json()["detail"]
    assert read_order(client)["items"][0]["quantity"] == 10


def test_noop_edit_does_not_create_a_new_revision(client) -> None:
    offer = apply_scenario(client, "offer_ready")
    response = client.patch("/api/orders/853933/items", json=make_edit_payload(offer))
    assert response.status_code == 200
    assert response.json()["offerRevision"] == 0
    assert response.json()["invoice"]["revision"] == 0
