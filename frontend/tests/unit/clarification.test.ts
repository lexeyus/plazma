import { describe, expect, it } from "vitest";
import type { OrderItem } from "../../app/types/order";
import {
  canConfirmClarification,
  getClarificationLineTotal,
  getClarificationProgress,
  getPreviewTotalKopecks,
  groupOrderItems,
  toClarificationPayload,
} from "../../app/utils/clarification";
import { getExcludedSummary, getHeroContent } from "../../app/utils/workflow";
import { makeOrder } from "./fixtures";

function clarificationItem(position: number, name: string, optionIds: [number, number]): OrderItem {
  return {
    position,
    clientName: name,
    supplierName: null,
    supplierSku: null,
    quantity: 2,
    unit: "шт.",
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status: "clarification",
    imageUrl: `/images/products/item-${position}.webp`,
    clarificationQuestion: `Что уточнить по ${name}?`,
    clarificationOptions: [
      { id: optionIds[0], title: `${name}: базовый`, supplierSku: "A", unitPriceKopecks: 10_000, shippingEta: null },
      { id: optionIds[1], title: `${name}: улучшенный`, supplierSku: "B", unitPriceKopecks: 15_000, shippingEta: null },
    ],
  };
}

function makeClarificationOrder() {
  const base = makeOrder();
  const pending = base.items[2]!;
  const matched: OrderItem = {
    ...pending,
    position: 3,
    status: "matched",
    supplierName: "Подобранный товар",
    supplierSku: "OK-3",
    unitPriceKopecks: 5_000,
    lineTotalKopecks: 20_000,
    shippingEta: "2 дня",
    quantity: 4,
  };
  const excluded: OrderItem = { ...pending, position: 4, status: "not_offered" };
  return makeOrder({
    workflowStatus: "clarification",
    items: [clarificationItem(1, "Первый товар", [11, 12]), clarificationItem(2, "Второй товар", [21, 22]), matched, excluded],
    totalCount: 4,
    matchedCount: 1,
    clarificationCount: 2,
    pendingCount: 0,
    notOfferedCount: 1,
    removedCount: 0,
    totalKopecks: 20_000,
    totalIsFinal: false,
    invoice: null,
    canEdit: false,
    canDemoPay: false,
  });
}

describe("clarification selection helpers", () => {
  it("puts clarification items first and excluded items in their own group", () => {
    const groups = groupOrderItems(makeClarificationOrder());
    expect(groups.attention.map((item) => item.position)).toEqual([1, 2]);
    expect(groups.included.map((item) => item.position)).toEqual([3]);
    expect(groups.excluded.map((item) => item.position)).toEqual([4]);
  });

  it("updates preview total, per-line amount and confirmation readiness from the draft", () => {
    const order = makeClarificationOrder();
    expect(getPreviewTotalKopecks(order, {})).toBe(20_000);
    expect(canConfirmClarification(order, {})).toBe(false);
    expect(getClarificationProgress(order, {})).toMatchObject({ selected: 0, total: 2, remaining: 2 });
    expect(getClarificationLineTotal(order.items[0]!, {})).toBeNull();

    const withFirst = { 1: 11 } as const;
    expect(getPreviewTotalKopecks(order, withFirst)).toBe(20_000 + 10_000 * 2);
    expect(getClarificationLineTotal(order.items[0]!, withFirst)).toBe(20_000);
    expect(canConfirmClarification(order, withFirst)).toBe(false);

    const complete = { 1: 11, 2: "remove" as const };
    expect(getClarificationProgress(order, complete)).toMatchObject({ selected: 2, remaining: 0, complete: true });
    expect(canConfirmClarification(order, complete)).toBe(true);
    expect(getPreviewTotalKopecks(order, complete)).toBe(40_000);
    expect(toClarificationPayload(order, complete)).toEqual({
      expectedRevision: 0,
      choices: [
        { position: 1, optionId: 11 },
        { position: 2, optionId: null },
      ],
    });
  });

  it("explains which positions need a choice instead of the old generic text", () => {
    const hero = getHeroContent(makeClarificationOrder());
    expect(hero.next).toContain("Первый товар");
    expect(hero.next).toContain("Второй товар");
    expect(hero.next).toContain("Подтвердить");
    expect(getExcludedSummary(makeClarificationOrder())).toBe("1 не вошла в предложение");
  });
});
