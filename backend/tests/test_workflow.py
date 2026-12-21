from app.domain.workflow import (
    ALLOWED_WORKFLOW_TRANSITIONS,
    WORKFLOW_STAGES,
    can_cancel_order,
    can_edit_order,
    can_payment_transition,
    can_transition,
)


def test_main_chain_is_explicit() -> None:
    assert WORKFLOW_STAGES == (
        "received",
        "sourcing",
        "offer_ready",
        "processing",
        "shipped",
        "completed",
    )
    for current, target in zip(WORKFLOW_STAGES, WORKFLOW_STAGES[1:], strict=False):
        assert can_transition(current, target)


def test_branches_and_guards() -> None:
    assert can_transition("sourcing", "clarification")
    assert can_transition("clarification", "sourcing")
    assert can_transition("offer_ready", "cancelled")
    assert not can_transition("shipped", "cancelled")
    assert not can_transition("completed", "sourcing")
    assert ALLOWED_WORKFLOW_TRANSITIONS["sourcing"]
    assert can_payment_transition("unpaid", "processing")
    assert can_payment_transition("processing", "paid")
    assert not can_payment_transition("unpaid", "paid")


def test_cancelling_is_allowed_only_before_shipping() -> None:
    for status in ("received", "sourcing", "clarification", "offer_ready", "processing"):
        assert can_cancel_order(status)
    for status in ("shipped", "completed", "cancelled"):
        assert not can_cancel_order(status)
    assert can_payment_transition("paid", "refunded")
    assert not can_payment_transition("processing", "refunded")


def test_editing_only_before_payment_in_offer() -> None:
    assert can_edit_order("offer_ready", "unpaid")
    assert can_edit_order("offer_ready", "failed")
    assert not can_edit_order("offer_ready", "processing")
    assert not can_edit_order("offer_ready", "paid")
    assert not can_edit_order("sourcing", "unpaid")
