from __future__ import annotations

from tests.helpers import clarification_choices, order_in_state, read_order, read_orders


def test_clarification_order_has_alternatives_and_no_invoice(client) -> None:
    order = order_in_state(client, "clarification")
    assert order["workflowStatus"] == "clarification"
    assert order["invoice"] is None
    assert order["canEdit"] is False
    assert order["canDemoPay"] is False
    assert order["clarificationCount"] == 2
    assert order["matchedCount"] == 7
    assert order["notOfferedCount"] == 1
    assert order["pendingCount"] == 0
    assert order["totalKopecks"] == 12_231_600

    items = {item["position"]: item for item in order["items"]}
    first = items[3]
    second = items[4]
    assert first["status"] == "clarification"
    assert first["clarificationQuestion"]
    assert first["supplierName"] is None
    assert first["unitPriceKopecks"] is None
    assert len(first["clarificationOptions"]) == 3
    assert len({option["unitPriceKopecks"] for option in first["clarificationOptions"]}) > 1
    assert len(second["clarificationOptions"]) == 2
    assert second["clarificationQuestion"]
    assert all(
        option["id"] and option["title"]
        for option in first["clarificationOptions"] + second["clarificationOptions"]
    )


def _confirm(client, order, option_indexes):
    return client.post(
        f"/api/orders/{order['number']}/clarification/confirm",
        json=clarification_choices(order, option_indexes),
    )


def test_confirmation_applies_selected_variants_and_issues_invoice(client) -> None:
    order = order_in_state(client, "clarification")
    response = _confirm(client, order, {3: 1, 4: 0})
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["workflowStatus"] == "offer_ready"
    assert data["clarificationCount"] == 0
    assert data["matchedCount"] == 9
    assert data["notOfferedCount"] == 1
    assert data["totalKopecks"] == 12_231_600 + 39_800 * 12 + 45_500 * 10
    assert data["totalIsFinal"] is True
    assert data["canEdit"] is True
    assert data["canDemoPay"] is True
    assert data["invoice"] is not None
    assert data["invoice"]["revision"] == 0
    assert data["invoice"]["number"] == f"DEMO-{order['number']}"

    items = {item["position"]: item for item in data["items"]}
    assert items[3]["status"] == "matched"
    assert items[3]["supplierName"] == "Отвод ПВХ DN110, 45°, клеевой"
    assert items[3]["unitPriceKopecks"] == 39_800
    assert items[3]["lineTotalKopecks"] == 39_800 * 12
    assert items[3]["clarificationQuestion"] is None
    assert items[3]["clarificationOptions"] == []
    assert items[4]["unitPriceKopecks"] == 45_500

    invoice = client.get(data["invoice"]["downloadUrl"])
    assert invoice.status_code == 200
    assert invoice.content.startswith(b"%PDF-")
    assert read_order(client, order["number"])["workflowStatus"] == "offer_ready"
    summary = next(item for item in read_orders(client) if item["number"] == order["number"])
    assert summary["clarificationCount"] == 0
    assert summary["invoice"]["revision"] == 0

    assert _confirm(client, order, {3: 0, 4: 0}).status_code == 409


def test_confirmation_supports_delete_option(client) -> None:
    order = order_in_state(client, "clarification")
    response = _confirm(client, order, {3: None, 4: 1})
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["workflowStatus"] == "offer_ready"
    assert data["clarificationCount"] == 0
    assert data["matchedCount"] == 8
    assert data["removedCount"] == 1
    assert data["totalKopecks"] == 12_231_600 + 48_900 * 10
    items = {item["position"]: item for item in data["items"]}
    assert items[3]["status"] == "removed"
    assert items[3]["unitPriceKopecks"] is None
    assert items[4]["status"] == "matched"
    assert data["invoice"] is not None


def test_confirmation_validation_is_atomic(client) -> None:
    order = order_in_state(client, "clarification")
    number = order["number"]

    missing = clarification_choices(order)
    missing["choices"] = missing["choices"][:1]
    assert client.post(f"/api/orders/{number}/clarification/confirm", json=missing).status_code == 422

    foreign = clarification_choices(order)
    item_4 = next(item for item in order["items"] if item["position"] == 4)
    foreign["choices"][0]["optionId"] = item_4["clarificationOptions"][0]["id"]
    assert client.post(f"/api/orders/{number}/clarification/confirm", json=foreign).status_code == 422

    duplicate = clarification_choices(order)
    duplicate["choices"].append(dict(duplicate["choices"][0]))
    assert client.post(f"/api/orders/{number}/clarification/confirm", json=duplicate).status_code == 422

    stale = clarification_choices(order)
    stale["expectedRevision"] = 99
    assert client.post(f"/api/orders/{number}/clarification/confirm", json=stale).status_code == 409

    unchanged = read_order(client, number)
    assert unchanged["workflowStatus"] == "clarification"
    assert unchanged["clarificationCount"] == 2
    assert unchanged["invoice"] is None

    offer = order_in_state(client, "offer_ready")
    wrong_state = clarification_choices(order)
    response = client.post(f"/api/orders/{offer['number']}/clarification/confirm", json=wrong_state)
    assert response.status_code == 409
