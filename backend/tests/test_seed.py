from datetime import UTC, datetime, timedelta

from app.config import DEFAULT_SEED_DIR
from app.domain.demo_states import build_demo_order_specs
from app.services.seed import load_seed


def test_seed_matches_supplied_totals_and_counts() -> None:
    seed = load_seed(DEFAULT_SEED_DIR)
    assert seed.number == "853933"
    assert len(seed.items) == 10
    assert sum(item.status == "matched" for item in seed.items) == 9
    assert sum(item.status == "pending" for item in seed.items) == 1
    assert sum(item.line_total_kopecks or 0 for item in seed.items) == 13_178_600
    assert sum(item.line_total_kopecks or 0 for item in seed.items) == seed.total_kopecks
    for item in seed.items:
        if item.status == "matched":
            assert item.unit_price_kopecks is not None
            assert item.line_total_kopecks == item.quantity * item.unit_price_kopecks
        else:
            assert item.unit_price_kopecks is None
            assert item.line_total_kopecks is None
            assert item.supplier_name is None
            assert item.shipping_eta is None
    pending = next(item for item in seed.items if item.status == "pending")
    assert pending.position == 10
    assert pending.quantity == 4
    assert pending.unit == "шт."


def test_demo_order_specs_cover_states_and_years() -> None:
    now = datetime(2026, 12, 20, 12, 0, tzinfo=UTC)
    specs = build_demo_order_specs(now)

    assert len(specs) == 18
    assert len({spec.number for spec in specs}) == 18
    assert specs[0].number == "853933"
    assert specs[0].state.key == "sourcing"
    assert specs[0].created_at == now - timedelta(days=2)

    recent = [spec for spec in specs if spec.created_at > now - timedelta(days=365)]
    assert [spec.state.key for spec in recent] == [
        "sourcing",
        "offer_ready",
        "payment_processing",
        "shipped",
        "clarification",
        "processing",
        "completed",
        "cancelled",
    ]
    by_year = {}
    for spec in specs:
        by_year[spec.created_at.year] = by_year.get(spec.created_at.year, 0) + 1
    assert by_year == {2026: 8, 2025: 4, 2024: 4, 2023: 2}
