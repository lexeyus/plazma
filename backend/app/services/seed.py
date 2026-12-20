from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

IMAGE_KEYS: dict[int, str] = {
    1: "pipe-110-3000",
    2: "pipe-110-2000",
    3: "elbow-110-45",
    4: "elbow-110-87",
    5: "tee-110-45",
    6: "coupling-110",
    7: "cap-110",
    8: "pipe-160-3000",
    9: "check-valve-110",
    10: "tee-160-110-45",
}

EXPECTED_COUNT = 10
EXPECTED_MATCHED = 9
EXPECTED_PENDING = 1


@dataclass(frozen=True)
class SeedItem:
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
    image_key: str


@dataclass(frozen=True)
class SeedInvoice:
    number: str
    filename: str
    is_training: bool
    note: str


@dataclass(frozen=True)
class SeedPayer:
    name: str
    inn: str
    kpp: str
    address: str
    email: str
    is_fictional: bool
    note: str


@dataclass(frozen=True)
class SeedOrder:
    number: str
    payment_status: str
    currency: str
    total_kopecks: int
    payer: SeedPayer
    invoice: SeedInvoice
    items: tuple[SeedItem, ...]


def load_seed(seed_dir: Path) -> SeedOrder:
    raw_path = seed_dir / "order-853933.json"
    data = json.loads(raw_path.read_text(encoding="utf-8"))
    items: list[SeedItem] = []

    for raw in data["items"]:
        position = int(raw["id"])
        if raw["status"] == "matched":
            unit_price = raw["unitPriceKopecks"]
            line_total = raw["lineTotalKopecks"]
            if unit_price is None or line_total is None:
                raise ValueError(f"Оценённая позиция {position} должна иметь цену")
            if unit_price * raw["quantity"] != line_total:
                raise ValueError(f"Сумма строки {position} не совпадает с количеством × цену")
        else:
            if raw["unitPriceKopecks"] is not None or raw["lineTotalKopecks"] is not None:
                raise ValueError(f"Неоценённая позиция {position} не должна иметь цену")
        items.append(
            SeedItem(
                position=position,
                client_name=raw["clientName"],
                supplier_name=raw.get("supplierName"),
                supplier_sku=raw.get("supplierSku"),
                quantity=int(raw["quantity"]),
                unit=raw["unit"],
                unit_price_kopecks=raw.get("unitPriceKopecks"),
                line_total_kopecks=raw.get("lineTotalKopecks"),
                shipping_eta=raw.get("shippingEta"),
                status=raw["status"],
                image_key=IMAGE_KEYS[position],
            )
        )

    items.sort(key=lambda item: item.position)
    matched = sum(item.status == "matched" for item in items)
    pending = sum(item.status == "pending" for item in items)
    total = sum(item.line_total_kopecks or 0 for item in items)
    if (len(items), matched, pending) != (EXPECTED_COUNT, EXPECTED_MATCHED, EXPECTED_PENDING):
        raise ValueError("Исходные данные не соответствуют ожидаемым 10 / 9 / 1")
    if total != int(data["totalKopecks"]):
        raise ValueError("Итог не совпадает с суммой оценённых строк")
    if data["currency"] != "RUB":
        raise ValueError("Поддерживается только RUB")
    if not (seed_dir / data["invoice"]["filename"]).is_file():
        raise ValueError("В seed-каталоге отсутствует PDF счёта")

    payer = data["payer"]
    invoice = data["invoice"]
    return SeedOrder(
        number=str(data["number"]),
        payment_status=data["paymentStatus"],
        currency=data["currency"],
        total_kopecks=data["totalKopecks"],
        payer=SeedPayer(
            name=payer["name"],
            inn=payer["inn"],
            kpp=payer["kpp"],
            address=payer["address"],
            email=payer["email"],
            is_fictional=bool(payer["isFictional"]),
            note=payer["note"],
        ),
        invoice=SeedInvoice(
            number=invoice["number"],
            filename=invoice["filename"],
            is_training=bool(invoice["isTraining"]),
            note=invoice["note"],
        ),
        items=tuple(items),
    )
