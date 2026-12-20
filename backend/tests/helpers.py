from __future__ import annotations

from typing import Any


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


def read_order(client) -> dict[str, Any]:
    response = client.get("/api/orders/853933")
    assert response.status_code == 200, response.text
    return response.json()


def apply_scenario(client, key: str) -> dict[str, Any]:
    response = client.post("/api/demo/scenarios/apply", json={"key": key})
    assert response.status_code == 200, response.text
    return response.json()
