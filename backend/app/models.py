from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


def utcnow() -> datetime:
    return datetime.now(UTC)


class DemoSession(Base):
    __tablename__ = "demo_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    last_seen_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    orders: Mapped[list[Order]] = relationship(back_populates="session", cascade="all, delete-orphan")


class Order(Base):
    __tablename__ = "orders"
    __table_args__ = (UniqueConstraint("session_id", "number", name="uq_order_session_number"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    session_id: Mapped[str] = mapped_column(ForeignKey("demo_sessions.id", ondelete="CASCADE"), index=True)
    number: Mapped[str] = mapped_column(String(32), index=True)
    workflow_status: Mapped[str] = mapped_column(String(32))
    payment_status: Mapped[str] = mapped_column(String(32))
    offer_revision: Mapped[int] = mapped_column(Integer, default=0)
    currency: Mapped[str] = mapped_column(String(3), default="RUB")

    payer_name: Mapped[str] = mapped_column(String(255))
    payer_inn: Mapped[str] = mapped_column(String(32))
    payer_kpp: Mapped[str] = mapped_column(String(32))
    payer_address: Mapped[str] = mapped_column(String(512))
    payer_email: Mapped[str] = mapped_column(String(255))
    payer_is_fictional: Mapped[bool] = mapped_column(default=True)
    payer_note: Mapped[str] = mapped_column(Text)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    session: Mapped[DemoSession] = relationship(back_populates="orders")
    items: Mapped[list[OrderItem]] = relationship(
        back_populates="order",
        cascade="all, delete-orphan",
        order_by="OrderItem.position",
    )
    invoices: Mapped[list[Invoice]] = relationship(
        back_populates="order",
        cascade="all, delete-orphan",
        order_by="Invoice.revision",
    )


class OrderItem(Base):
    __tablename__ = "order_items"
    __table_args__ = (UniqueConstraint("order_id", "position", name="uq_order_item_position"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer)
    client_name: Mapped[str] = mapped_column(String(512))
    supplier_name: Mapped[str | None] = mapped_column(String(512), nullable=True)
    supplier_sku: Mapped[str | None] = mapped_column(String(128), nullable=True)
    quantity: Mapped[int] = mapped_column(Integer)
    unit: Mapped[str] = mapped_column(String(32), default="шт.")
    unit_price_kopecks: Mapped[int | None] = mapped_column(Integer, nullable=True)
    shipping_eta: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # matched | pending | not_offered | removed | clarification
    status: Mapped[str] = mapped_column(String(32))
    image_key: Mapped[str] = mapped_column(String(128))
    clarification_question: Mapped[str | None] = mapped_column(Text, nullable=True)

    order: Mapped[Order] = relationship(back_populates="items")
    clarification_options: Mapped[list[OrderItemOption]] = relationship(
        back_populates="item",
        cascade="all, delete-orphan",
        order_by="OrderItemOption.sort_order",
    )


class OrderItemOption(Base):
    __tablename__ = "order_item_options"

    id: Mapped[int] = mapped_column(primary_key=True)
    order_item_id: Mapped[int] = mapped_column(ForeignKey("order_items.id", ondelete="CASCADE"), index=True)
    sort_order: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String(512))
    supplier_sku: Mapped[str | None] = mapped_column(String(128), nullable=True)
    unit_price_kopecks: Mapped[int] = mapped_column(Integer)
    shipping_eta: Mapped[str | None] = mapped_column(String(255), nullable=True)

    item: Mapped[OrderItem] = relationship(back_populates="clarification_options")


class Invoice(Base):
    __tablename__ = "invoices"
    __table_args__ = (UniqueConstraint("order_id", "revision", name="uq_invoice_revision"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"), index=True)
    revision: Mapped[int] = mapped_column(Integer)
    number: Mapped[str] = mapped_column(String(64))
    filename: Mapped[str] = mapped_column(String(255))
    storage_key: Mapped[str] = mapped_column(String(512))
    is_training: Mapped[bool] = mapped_column(default=True)
    note: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    order: Mapped[Order] = relationship(back_populates="invoices")
