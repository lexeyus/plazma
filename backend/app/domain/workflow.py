from typing import Final

WORKFLOW_STAGES: Final = ("received", "sourcing", "offer_ready", "processing", "shipped", "completed")
BRANCH_STAGES: Final = ("clarification", "cancelled")
WORKFLOW_STATUSES: Final = WORKFLOW_STAGES + BRANCH_STAGES
PAYMENT_STATUSES: Final = ("unpaid", "processing", "paid", "failed", "refunded")

ALLOWED_WORKFLOW_TRANSITIONS: Final[dict[str, frozenset[str]]] = {
    "received": frozenset({"sourcing", "cancelled"}),
    "sourcing": frozenset({"clarification", "offer_ready", "cancelled"}),
    "clarification": frozenset({"sourcing", "cancelled"}),
    "offer_ready": frozenset({"processing", "cancelled"}),
    "processing": frozenset({"shipped", "cancelled"}),
    "shipped": frozenset({"completed"}),
    "completed": frozenset(),
    "cancelled": frozenset(),
}

ALLOWED_PAYMENT_TRANSITIONS: Final[dict[str, frozenset[str]]] = {
    "unpaid": frozenset({"processing"}),
    "processing": frozenset({"paid", "failed"}),
    "failed": frozenset({"processing"}),
    "paid": frozenset({"refunded"}),
    "refunded": frozenset(),
}

EDITABLE_PAYMENT_STATUSES: Final = frozenset({"unpaid", "failed"})


def can_edit_order(workflow_status: str, payment_status: str) -> bool:
    """Order content may change only in an unpaid offer."""
    return workflow_status == "offer_ready" and payment_status in EDITABLE_PAYMENT_STATUSES


def can_demo_pay(workflow_status: str, payment_status: str) -> bool:
    return can_edit_order(workflow_status, payment_status)


def can_cancel_order(workflow_status: str) -> bool:
    """A buyer may cancel an active request until it has been shipped."""
    return can_transition(workflow_status, "cancelled")


def can_transition(workflow_status: str, target: str) -> bool:
    return target in ALLOWED_WORKFLOW_TRANSITIONS.get(workflow_status, frozenset())


def can_payment_transition(current: str, target: str) -> bool:
    return target in ALLOWED_PAYMENT_TRANSITIONS.get(current, frozenset())
