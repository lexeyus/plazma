from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic.alias_generators import to_camel


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class StrictApiModel(ApiModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        extra="forbid",
    )


class PayerOut(ApiModel):
    name: str
    inn: str
    kpp: str
    address: str
    email: str
    is_fictional: bool
    note: str


class ClarificationOptionOut(ApiModel):
    id: int
    title: str
    supplier_sku: str | None
    unit_price_kopecks: int
    shipping_eta: str | None


class OrderItemOut(ApiModel):
    position: int
    client_name: str
    supplier_name: str | None
    supplier_sku: str | None
    quantity: int
    unit: str
    unit_price_kopecks: int | None
    line_total_kopecks: int | None
    shipping_eta: str | None
    status: str
    image_url: str
    clarification_question: str | None
    clarification_options: list[ClarificationOptionOut]


class InvoiceOut(ApiModel):
    number: str
    revision: int
    filename: str
    download_url: str
    is_training: bool
    note: str
    created_at: datetime


class OrderPreviewItemOut(ApiModel):
    position: int
    client_name: str
    image_url: str


class OrderSummaryOut(ApiModel):
    number: str
    created_at: datetime
    workflow_status: str
    payment_status: str
    total_count: int
    matched_count: int
    pending_count: int
    not_offered_count: int
    removed_count: int
    clarification_count: int
    total_kopecks: int
    total_is_final: bool
    preview_items: list[OrderPreviewItemOut]
    invoice: InvoiceOut | None


class OrderOut(ApiModel):
    number: str
    created_at: datetime
    workflow_status: str
    payment_status: str
    offer_revision: int
    total_count: int
    matched_count: int
    pending_count: int
    not_offered_count: int
    removed_count: int
    clarification_count: int
    total_kopecks: int
    total_is_final: bool
    can_edit: bool
    can_demo_pay: bool
    can_cancel: bool
    payer: PayerOut
    invoice: InvoiceOut | None
    items: list[OrderItemOut]


class ProfileOut(ApiModel):
    name: str
    email: str
    inn: str


class EditItemIn(StrictApiModel):
    position: int = Field(ge=1, le=10)
    quantity: int = Field(ge=1, le=999)
    included: bool

    @field_validator("quantity", mode="before")
    @classmethod
    def _quantity_must_be_integer(cls, value: object) -> object:
        if isinstance(value, bool):
            raise ValueError("Количество должно быть целым числом")
        if isinstance(value, float) and not value.is_integer():
            raise ValueError("Количество должно быть целым числом")
        return value


class EditOrderIn(StrictApiModel):
    expected_revision: int = Field(ge=0)
    items: list[EditItemIn] = Field(min_length=1)

    @field_validator("items")
    @classmethod
    def _positions_are_unique(cls, items: list[EditItemIn]) -> list[EditItemIn]:
        positions = [item.position for item in items]
        if len(positions) != len(set(positions)):
            raise ValueError("Позиции в запросе не должны повторяться")
        return items


class DemoPayIn(StrictApiModel):
    expected_revision: int = Field(ge=0)


class CancelOrderIn(StrictApiModel):
    expected_revision: int = Field(ge=0)


class ClarificationChoiceIn(StrictApiModel):
    position: int = Field(ge=1, le=10)
    option_id: int | None


class ConfirmClarificationIn(StrictApiModel):
    expected_revision: int = Field(ge=0)
    choices: list[ClarificationChoiceIn] = Field(min_length=1)

    @field_validator("choices")
    @classmethod
    def _positions_are_unique(cls, choices: list[ClarificationChoiceIn]) -> list[ClarificationChoiceIn]:
        positions = [choice.position for choice in choices]
        if len(positions) != len(set(positions)):
            raise ValueError("Позиции в запросе не должны повторяться")
        return choices


class ResetOut(ApiModel):
    ok: bool
