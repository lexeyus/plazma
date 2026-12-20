from __future__ import annotations

from uuid import uuid4

from tests.helpers import apply_scenario, make_edit_payload, read_order


def test_initial_order_payload(client) -> None:
    order = read_order(client)
    assert order["number"] == "853933"
    assert order["workflowStatus"] == "sourcing"
    assert order["paymentStatus"] == "unpaid"
    assert order["offerRevision"] == 0
    assert order["demoScenario"] == "sourcing"
    assert order["totalCount"] == 10
    assert order["matchedCount"] == 9
    assert order["pendingCount"] == 1
    assert order["notOfferedCount"] == 0
    assert order["removedCount"] == 0
    assert order["totalKopecks"] == 13_178_600
    assert order["totalIsFinal"] is False
    assert order["canEdit"] is False
    assert order["canDemoPay"] is False
    assert order["payer"]["name"] == "ООО Учебный покупатель"
    assert order["payer"]["isFictional"] is True
    assert order["invoice"]["revision"] == 0
    assert order["invoice"]["downloadUrl"] == "/api/orders/853933/invoice"
    assert len(order["items"]) == 10
    by_position = {item["position"]: item for item in order["items"]}
    assert by_position[1]["clientName"].startswith("Труба НПВХ")
    assert by_position[1]["supplierName"].startswith("Труба ПВХ Sinikon")
    assert by_position[1]["unitPriceKopecks"] == 203_800
    assert by_position[1]["lineTotalKopecks"] == 1_630_400
    assert by_position[1]["shippingEta"] == "2-3 рабочих дня после оплаты"
    pending = by_position[10]
    assert pending["status"] == "pending"
    assert pending["unitPriceKopecks"] is None
    assert pending["lineTotalKopecks"] is None
    assert pending["supplierName"] is None
    assert pending["quantity"] == 4
    assert pending["unit"] == "шт."


def test_unknown_order_is_404(client) -> None:
    response = client.get("/api/orders/000000")
    assert response.status_code == 404
    assert response.json()["detail"] == "Заявка не найдена"


def test_request_without_session_is_rejected(client) -> None:
    response = client.get("/api/orders/853933", headers={"X-Demo-Session": ""})
    assert response.status_code == 400


def test_scenario_catalog_has_expected_states(client) -> None:
    response = client.get("/api/demo/scenarios")
    assert response.status_code == 200
    keys = [item["key"] for item in response.json()]
    assert keys == [
        "sourcing",
        "clarification",
        "offer_ready",
        "payment_processing",
        "processing",
        "shipped",
        "completed",
        "cancelled",
    ]


def test_sessions_are_isolated(client) -> None:
    first = read_order(client)
    other_headers = {"X-Demo-Session": str(uuid4())}
    apply_scenario(client, "offer_ready")
    changed = read_order(client)
    assert changed["workflowStatus"] == "offer_ready"
    assert changed["canEdit"] is True
    assert changed["items"][9]["status"] == "not_offered"
    assert changed["totalKopecks"] == first["totalKopecks"]

    other = client.get("/api/orders/853933", headers=other_headers)
    assert other.status_code == 200
    assert other.json()["workflowStatus"] == "sourcing"
    assert other.json()["pendingCount"] == 1
    assert client.get("/api/orders/853933").json()["workflowStatus"] == "offer_ready"


def test_scenario_apply_resets_session_changes(client) -> None:
    offer = apply_scenario(client, "offer_ready")
    edited = client.patch(
        "/api/orders/853933/items",
        json=make_edit_payload(offer, {1: {"quantity": 10}}),
    )
    assert edited.status_code == 200, edited.text
    assert edited.json()["offerRevision"] == 1
    assert edited.json()["totalKopecks"] == 13_586_200

    reset = apply_scenario(client, "offer_ready")
    assert reset["offerRevision"] == 0
    assert reset["items"][0]["quantity"] == 8
    assert reset["totalKopecks"] == 13_178_600
    assert reset["demoScenario"] == "offer_ready"
    assert reset["invoice"]["revision"] == 0


def test_unknown_scenario_is_422(client) -> None:
    response = client.post("/api/demo/scenarios/apply", json={"key": "nope"})
    assert response.status_code == 422


def test_demo_pay_only_from_ready_offer_and_locks_edit(client) -> None:
    read_order(client)
    response = client.post(
        "/api/orders/853933/demo-pay",
        json={"expectedRevision": 0},
    )
    assert response.status_code == 409

    offer = apply_scenario(client, "offer_ready")
    paid = client.post(
        "/api/orders/853933/demo-pay",
        json={"expectedRevision": offer["offerRevision"]},
    )
    assert paid.status_code == 200, paid.text
    data = paid.json()
    assert data["workflowStatus"] == "processing"
    assert data["paymentStatus"] == "paid"
    assert data["canEdit"] is False
    assert data["canDemoPay"] is False

    blocked = client.patch(
        "/api/orders/853933/items",
        json=make_edit_payload(data, {1: {"quantity": 10}}),
    )
    assert blocked.status_code == 409
    assert "до начала оплаты" in blocked.json()["detail"]

    stale_pay = client.post(
        "/api/orders/853933/demo-pay",
        json={"expectedRevision": offer["offerRevision"]},
    )
    assert stale_pay.status_code == 409
