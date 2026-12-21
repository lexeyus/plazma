import { describe, expect, it } from "vitest";
import {
  ORDER_DISPLAY_STATE_SEQUENCE,
  ORDER_STATE_META,
  draftFromOrder,
  draftTotal,
  getCountSummary,
  getHeroContent,
  getPaymentDescription,
  getProcessedCountLabel,
  getTimeline,
  isDraftChanged,
  toEditPayload,
  validateDraft,
} from "../../app/utils/workflow";
import { makeOrder } from "./fixtures";

describe("workflow presentation helpers", () => {
  it("marks passed, current and future steps for the default state", () => {
    const timeline = getTimeline(makeOrder());
    expect(timeline.map((step) => step.label)).toEqual([
      "Заявка получена",
      "Подбираем товары",
      "Предложение готово",
      "Заказ в работе",
      "Отгружено",
      "Завершено",
    ]);
    expect(timeline.map((step) => step.state)).toEqual([
      "done",
      "current",
      "upcoming",
      "upcoming",
      "upcoming",
      "upcoming",
    ]);
  });

  it("adds an explicit clarification step and hides stages when cancelled", () => {
    const clarification = getTimeline(makeOrder({ workflowStatus: "clarification" }));
    expect(clarification.some((step) => step.label === "Нужно уточнение" && step.state === "current")).toBe(true);
    expect(clarification.find((step) => step.key === "sourcing")?.state).toBe("done");
    expect(getTimeline(makeOrder({ workflowStatus: "cancelled" }))).toEqual([]);
  });

  it("treats unpaid offer as an action-required state", () => {
    const hero = getHeroContent(
      makeOrder({
        workflowStatus: "offer_ready",
        pendingCount: 0,
        notOfferedCount: 1,
        canEdit: true,
        canDemoPay: true,
      }),
    );
    expect(hero.title).toBe("Предложение готово");
    expect(hero.actionRequired).toBe(true);
    expect(hero.tag).toBe("Требуется ваше действие");
    expect(getPaymentDescription(makeOrder({ workflowStatus: "offer_ready" }))).toContain("Счёт готов к оплате");
  });

  it("uses cancelled-order copy instead of payment prompts", () => {
    expect(getPaymentDescription(makeOrder({ workflowStatus: "cancelled" }))).toContain("Оплата не требуется");
    expect(getPaymentDescription(makeOrder({ workflowStatus: "cancelled", paymentStatus: "paid" }))).toContain("Оплата уже получена");
    expect(getPaymentDescription(makeOrder({ workflowStatus: "cancelled", paymentStatus: "processing" }))).toContain("Платёж ещё обрабатывается");
    expect(getPaymentDescription(makeOrder({ workflowStatus: "cancelled", paymentStatus: "refunded" }))).toContain(
      "Возврат будет оформлен автоматически",
    );
  });

  it("describes partial sourcing as preliminary", () => {
    expect(getCountSummary(makeOrder())).toContain("2 из 3");
    expect(getHeroContent(makeOrder()).title).toBe("Подбираем товары");
    expect(getHeroContent(makeOrder()).actionRequired).toBe(false);
    expect(getHeroContent(makeOrder({ pendingCount: 0, notOfferedCount: 1, workflowStatus: "offer_ready" })).description).toContain(
      "изменить количество",
    );
  });

  it("turns only priced rows into editable drafts and recalculates their total", () => {
    const order = makeOrder({ workflowStatus: "offer_ready", pendingCount: 0, notOfferedCount: 1, canEdit: true });
    order.items[2]!.status = "not_offered";
    const rows = draftFromOrder(order);
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.position)).toEqual([1, 2]);
    expect(draftTotal(rows)).toBe(2_001_400);
    expect(isDraftChanged(rows)).toBe(false);

    rows[0]!.quantity = 10;
    expect(isDraftChanged(rows)).toBe(true);
    expect(draftTotal(rows)).toBe(2_001_400 + 2 * 203_800);
    const payload = toEditPayload(order, rows);
    expect(payload.expectedRevision).toBe(0);
    expect(payload.items).toEqual([
      { position: 1, quantity: 10, included: true },
      { position: 2, quantity: 14, included: true },
    ]);
    expect(validateDraft(rows)).toBeNull();
  });

  it("validates removal and invalid quantities before saving", () => {
    const rows = draftFromOrder(makeOrder({ workflowStatus: "offer_ready", pendingCount: 0, canEdit: true }));
    rows.forEach((row) => { row.included = false; });
    expect(validateDraft(rows)).toContain("хотя бы одна");

    rows[0]!.included = true;
    rows[0]!.quantity = 1000;
    expect(validateDraft(rows)).toContain("от 1 до 999");
    rows[0]!.quantity = 2.5;
    expect(validateDraft(rows)).toContain("целым");
    rows[0]!.quantity = Number.NaN;
    expect(validateDraft(rows)).toContain("целым");
  });

  it("shows an edited offer as sourcing again with a provisional total", () => {
    const hero = getHeroContent(
      makeOrder({
        workflowStatus: "sourcing",
        offerRevision: 1,
        pendingCount: 0,
        notOfferedCount: 1,
        totalIsFinal: false,
      }),
    );
    expect(hero.title).toBe("Подбираем товары");
    expect(hero.tag).toBe("Изменения приняты");
    expect(hero.description).toContain("Изменения приняты");
    expect(hero.description).toContain("предварительный");
  });

  it("marks only sourcing and shipped icons as animated", () => {
    expect(
      ORDER_DISPLAY_STATE_SEQUENCE.filter((state) => ORDER_STATE_META[state].animated),
    ).toEqual(["sourcing", "shipped"]);
    expect(ORDER_STATE_META.payment_processing.label).toBe("Платёж обрабатывается");
    expect(ORDER_STATE_META.sourcing.label).toBe("Подбираем товары");
    expect(ORDER_STATE_META.cancelled.label).toBe("Отменено");
  });

  it("shows processed items as a ratio before payment and as a single number after", () => {
    expect(getProcessedCountLabel(makeOrder({ paymentStatus: "unpaid", matchedCount: 9, totalCount: 10 }))).toBe("9/10");
    expect(getProcessedCountLabel(makeOrder({ paymentStatus: "processing", matchedCount: 9, totalCount: 10 }))).toBe("9/10");
    expect(getProcessedCountLabel(makeOrder({ paymentStatus: "paid", matchedCount: 9, totalCount: 10 }))).toBe("9");
  });
});
