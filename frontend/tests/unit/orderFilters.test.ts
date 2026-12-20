import { describe, expect, it } from "vitest";
import type { OrderSummary } from "../../app/types/order";
import {
  DEFAULT_PERIOD,
  buildPeriodOptions,
  filterOrders,
  getAvailableStatuses,
  getStatusCounts,
} from "../../app/utils/orderFilters";
import { getOrderDisplayState } from "../../app/utils/workflow";
import { makeSummary } from "./fixtures";

const now = new Date("2026-12-20T12:00:00.000Z");

const orders: OrderSummary[] = [
  makeSummary({ number: "853933", createdAt: "2026-12-18T10:00:00.000Z", workflowStatus: "sourcing" }),
  makeSummary({ number: "853932", createdAt: "2026-12-15T10:00:00.000Z", workflowStatus: "offer_ready" }),
  makeSummary({
    number: "853931",
    createdAt: "2026-12-11T10:00:00.000Z",
    workflowStatus: "offer_ready",
    paymentStatus: "processing",
    totalIsFinal: true,
  }),
  makeSummary({ number: "853930", createdAt: "2026-12-06T10:00:00.000Z", workflowStatus: "shipped", paymentStatus: "paid", totalIsFinal: true }),
  makeSummary({ number: "853929", createdAt: "2026-11-30T10:00:00.000Z", workflowStatus: "clarification" }),
  makeSummary({ number: "853928", createdAt: "2026-11-22T10:00:00.000Z", workflowStatus: "processing", paymentStatus: "paid", totalIsFinal: true }),
  makeSummary({ number: "853927", createdAt: "2026-11-03T10:00:00.000Z", workflowStatus: "completed", paymentStatus: "paid", totalIsFinal: true }),
  makeSummary({ number: "853926", createdAt: "2026-10-18T10:00:00.000Z", workflowStatus: "cancelled" }),
  makeSummary({ number: "853925", createdAt: "2025-11-18T10:00:00.000Z", workflowStatus: "completed", paymentStatus: "paid", totalIsFinal: true }),
  makeSummary({ number: "853924", createdAt: "2025-08-09T10:00:00.000Z", workflowStatus: "cancelled" }),
  makeSummary({ number: "853921", createdAt: "2024-10-07T10:00:00.000Z", workflowStatus: "completed", paymentStatus: "paid", totalIsFinal: true }),
  makeSummary({ number: "853918", createdAt: "2024-04-03T10:00:00.000Z", workflowStatus: "shipped", paymentStatus: "paid", totalIsFinal: true }),
  makeSummary({ number: "853916", createdAt: "2023-03-05T10:00:00.000Z", workflowStatus: "cancelled" }),
];

function filters(overrides: Partial<Parameters<typeof filterOrders>[1]> = {}) {
  return { statuses: [], period: DEFAULT_PERIOD, hideCancelled: false, ...overrides };
}

describe("order list filters", () => {
  it("builds period options from the dataset years plus rolling and all-time periods", () => {
    expect(buildPeriodOptions(orders).map((option) => option.value)).toEqual([
      "12m",
      "2026",
      "2025",
      "2024",
      "2023",
      "all",
    ]);
  });

  it("default window returns eight recent requests with all eight buyer-facing states", () => {
    const visible = filterOrders(orders, filters(), now);
    expect(visible).toHaveLength(8);
    expect(new Set(visible.map((order) => getOrderDisplayState(order)))).toEqual(
      new Set([
        "sourcing",
        "clarification",
        "offer_ready",
        "payment_processing",
        "processing",
        "shipped",
        "completed",
        "cancelled",
      ]),
    );
  });

  it("combines multiple statuses and the hidden-cancelled switch", () => {
    expect(filterOrders(orders, filters({ statuses: ["sourcing", "shipped"] }), now).map((order) => order.number)).toEqual([
      "853933",
      "853930",
    ]);
    expect(filterOrders(orders, filters({ statuses: ["shipped"], period: "all" }), now)).toHaveLength(2);
    expect(
      filterOrders(orders, filters({ period: "all", hideCancelled: true }), now).some(
        (order) => order.workflowStatus === "cancelled",
      ),
    ).toBe(false);
  });

  it("filters by calendar year and allows all time", () => {
    expect(filterOrders(orders, filters({ period: "2025" }), now).map((order) => order.number)).toEqual(["853925", "853924"]);
    expect(filterOrders(orders, filters({ period: "2023" }), now)).toHaveLength(1);
    expect(filterOrders(orders, filters({ period: "all" }), now)).toHaveLength(orders.length);
    expect(filterOrders(orders, filters({ period: "1980" }), now)).toEqual([]);
  });

  it("treats the rolling window boundary inclusively", () => {
    const boundary = makeSummary({ number: "999999", createdAt: "2025-12-20T12:00:00.000Z" });
    expect(filterOrders([boundary], filters(), now)).toHaveLength(1);
    expect(filterOrders([makeSummary({ number: "888888", createdAt: "2025-12-20T11:59:59.000Z" })], filters(), now)).toEqual([]);
  });

  it("keeps an explicit empty result when cancelled is selected and then hidden", () => {
    expect(filterOrders(orders, filters({ statuses: ["cancelled"], hideCancelled: true }), now)).toEqual([]);
  });

  it("derives status options and counts for the popup", () => {
    const available = getAvailableStatuses(orders);
    expect(available).toContain("payment_processing");
    expect(available).toContain("cancelled");
    const counts = getStatusCounts(orders, filters({ period: "all" }), now);
    expect(counts.sourcing).toBe(1);
    expect(counts.cancelled).toBe(3);
    expect(getStatusCounts(orders, filters({ period: "all", hideCancelled: true }), now).cancelled).toBe(0);
  });

  it("maps only the processing and failed payment variants to their own display states", () => {
    expect(getOrderDisplayState(makeSummary({ number: "1", createdAt: now.toISOString(), workflowStatus: "offer_ready", paymentStatus: "processing" }))).toBe("payment_processing");
    expect(getOrderDisplayState(makeSummary({ number: "2", createdAt: now.toISOString(), workflowStatus: "offer_ready", paymentStatus: "failed" }))).toBe("payment_failed");
    expect(getOrderDisplayState(makeSummary({ number: "3", createdAt: now.toISOString(), workflowStatus: "offer_ready", paymentStatus: "unpaid" }))).toBe("offer_ready");
  });
});
