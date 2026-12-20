from __future__ import annotations

from typing import Any

SOURCE_NUMBER = "853933"

STATE_MATCHERS: dict[str, tuple[str, str]] = {
    "sourcing": ("sourcing", "unpaid"),
    "clarification": ("clarification", "unpaid"),
    "offer_ready": ("offer_ready", "unpaid"),
    "payment_processing": ("offer_ready", "processing"),
    "processing": ("processing", "paid"),
    "shipped": ("shipped", "paid"),
    "completed": ("completed", "paid"),
    "cancelled": ("cancelled", "unpaid"),
}


def make_edit_payload(
    order: dict[str, Any], changes: dict[int, dict[str, Any]] | None = None
) -> dict[str, Any]:
    changes = changes or {}
    items: list[dict[str, Any]] = []
    for item in order["items"]:
        if item["unitPriceKopecks"] is None or item["status"] not in {"matched", "removed"}:
            continue
        position = item["position"]
        override = changes.get(position, {})
        items.append(
            {
                "position": position,
                "quantity": override.get("quantity", item["quantity"]),
                "included": override.get("included", item["status"] == "matched"),
            }
        )
    return {"expectedRevision": order["offerRevision"], "items": items}


def read_orders(client) -> list[dict[str, Any]]:
    response = client.get("/api/orders")
    assert response.status_code == 200, response.text
    return response.json()


def read_order(client, number: str = SOURCE_NUMBER) -> dict[str, Any]:
    response = client.get(f"/api/orders/{number}")
    assert response.status_code == 200, response.text
    return response.json()


def order_in_state(client, state_key: str) -> dict[str, Any]:
    workflow_status, payment_status = STATE_MATCHERS[state_key]
    matches = [
        summary
        for summary in read_orders(client)
        if summary["workflowStatus"] == workflow_status and summary["paymentStatus"] == payment_status
    ]
    assert matches, f"Нет заявки в состоянии {state_key}"
    return read_order(client, matches[0]["number"])


def clarification_choices(
    order: dict[str, Any],
    option_indexes: dict[int, int | None] | None = None,
) -> dict[str, Any]:
    """Build a confirm payload; None means the delete option for that position."""
    option_indexes = option_indexes or {}
    choices: list[dict[str, Any]] = []
    for item in order["items"]:
        if item["status"] != "clarification":
            continue
        index = option_indexes.get(item["position"], 0)
        option_id = None if index is None else item["clarificationOptions"][index]["id"]
        choices.append({"position": item["position"], "optionId": option_id})
    return {"expectedRevision": order["offerRevision"], "choices": choices}
