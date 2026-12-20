from app.config import DEFAULT_SEED_DIR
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
