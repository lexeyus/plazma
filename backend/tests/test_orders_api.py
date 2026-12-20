from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import uuid4

from tests.helpers import make_edit_payload, order_in_state, read_order, read_orders


def test_initial_source_order_payload(client) -> None:
    order = read_order(client)
    assert order["number"] == "853933"
    assert order["createdAt"]
    assert order["workflowStatus"] == "sourcing"
    assert order["paymentStatus"] == "unpaid"
    assert order["offerRevision"] == 0
    assert "demoScenario" not in order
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
    assert order["invoice"]["number"] == "DEMO-853933"
    assert order["invoice"]["createdAt"]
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


def test_orders_list_has_eighteen_dated_variants(client) -> None:
    summaries = read_orders(client)
    assert len(summaries) == 18
    numbers = [item["number"] for item in summaries]
    assert len(set(numbers)) == 18
    assert numbers[0] == "853933"

    created = [datetime.fromisoformat(item["createdAt"]) for item in summaries]
    assert created == sorted(created, reverse=True)

    recent_cutoff = datetime.now(UTC) - timedelta(days=365)
    recent = [item for item in summaries if datetime.fromisoformat(item["createdAt"]) >= recent_cutoff]
    assert len(recent) >= 8
    assert {(item["workflowStatus"], item["paymentStatus"]) for item in recent[:8]} == {
        ("sourcing", "unpaid"),
        ("clarification", "unpaid"),
        ("offer_ready", "unpaid"),
        ("offer_ready", "processing"),
        ("processing", "paid"),
        ("shipped", "paid"),
        ("completed", "paid"),
        ("cancelled", "unpaid"),
    }

    current_year = datetime.now(UTC).year
    by_year: dict[int, int] = {}
    for date in created:
        by_year[date.year] = by_year.get(date.year, 0) + 1
    assert by_year.get(current_year - 1) == 4
    assert by_year.get(current_year - 2) == 4
    assert by_year.get(current_year - 3) == 2

    for summary in summaries:
        assert len(summary["previewItems"]) == 5
        assert [item["position"] for item in summary["previewItems"]] == [1, 2, 3, 4, 5]
        assert summary["previewItems"][0]["imageUrl"].startswith("/images/products/")
        assert summary["previewItems"][0]["clientName"]
        assert "items" not in summary
        invoice = summary["invoice"]
        assert invoice["downloadUrl"] == f"/api/orders/{summary['number']}/invoice"
        assert invoice["createdAt"]
        if summary["number"] == "853933":
            assert invoice["number"] == "DEMO-853933"
            assert invoice["filename"] == "invoice-demo.pdf"
        else:
            assert invoice["number"] == f"DEMO-{summary['number']}"

    invoice_numbers = [item["invoice"]["number"] for item in summaries]
    assert len(set(invoice_numbers)) == len(summaries)


def test_summary_matches_detail(client) -> None:
    summaries = read_orders(client)
    offer_summary = next(item for item in summaries if item["workflowStatus"] == "offer_ready")
    detail = read_order(client, offer_summary["number"])
    for field in (
        "number",
        "workflowStatus",
        "paymentStatus",
        "totalKopecks",
        "totalIsFinal",
        "matchedCount",
        "pendingCount",
    ):
        assert detail[field] == offer_summary[field]
    assert detail["invoice"] == offer_summary["invoice"]


def test_unknown_order_is_404(client) -> None:
    response = client.get("/api/orders/000000")
    assert response.status_code == 404
    assert response.json()["detail"] == "Заявка не найдена"


def test_request_without_session_is_rejected(client) -> None:
    response = client.get("/api/orders", headers={"X-Demo-Session": ""})
    assert response.status_code == 400


def test_sessions_are_isolated(client) -> None:
    offer = order_in_state(client, "offer_ready")
    change = client.patch(
        f"/api/orders/{offer['number']}/items",
        json=make_edit_payload(offer, {1: {"quantity": 10}}),
    )
    assert change.status_code == 200, change.text

    other = client.get(f"/api/orders/{offer['number']}", headers={"X-Demo-Session": str(uuid4())})
    assert other.status_code == 200
    assert other.json()["workflowStatus"] == "offer_ready"
    assert other.json()["items"][0]["quantity"] == 8
    assert client.get(f"/api/orders/{offer['number']}").json()["workflowStatus"] == "sourcing"


def test_profile_is_available(client) -> None:
    response = client.get("/api/profile")
    assert response.status_code == 200
    assert response.json() == {
        "name": "ООО Учебный покупатель",
        "email": "buyer@example.com",
        "inn": "0000000000",
    }


def test_old_scenario_endpoints_are_removed(client) -> None:
    assert client.get("/api/demo/scenarios").status_code == 404
    assert client.post("/api/demo/scenarios/apply", json={"key": "offer_ready"}).status_code == 404


def test_demo_pay_only_from_ready_offer_and_locks_edit(client) -> None:
    source = read_order(client)
    response = client.post(
        f"/api/orders/{source['number']}/demo-pay",
        json={"expectedRevision": 0},
    )
    assert response.status_code == 409

    offer = order_in_state(client, "offer_ready")
    paid = client.post(
        f"/api/orders/{offer['number']}/demo-pay",
        json={"expectedRevision": offer["offerRevision"]},
    )
    assert paid.status_code == 200, paid.text
    data = paid.json()
    assert data["workflowStatus"] == "processing"
    assert data["paymentStatus"] == "paid"
    assert data["canEdit"] is False
    assert data["canDemoPay"] is False

    blocked = client.patch(
        f"/api/orders/{offer['number']}/items",
        json=make_edit_payload(data, {1: {"quantity": 10}}),
    )
    assert blocked.status_code == 409

    summaries = {item["number"]: item for item in read_orders(client)}
    assert summaries[offer["number"]]["workflowStatus"] == "processing"
    assert summaries[offer["number"]]["paymentStatus"] == "paid"

    stale_pay = client.post(
        f"/api/orders/{offer['number']}/demo-pay",
        json={"expectedRevision": offer["offerRevision"]},
    )
    assert stale_pay.status_code == 409
