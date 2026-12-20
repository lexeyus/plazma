import type { OrderDisplayState, OrderSummary } from "~/types/order";
import { ORDER_DISPLAY_STATE_SEQUENCE, getOrderDisplayState } from "./workflow";

export const DEFAULT_PERIOD = "12m";

export interface OrderFilterState {
  statuses: OrderDisplayState[];
  period: string;
  hideCancelled: boolean;
}

export interface PeriodOption {
  value: string;
  label: string;
}

export function buildPeriodOptions(orders: readonly OrderSummary[]): PeriodOption[] {
  const years = Array.from(new Set(orders.map((order) => new Date(order.createdAt).getUTCFullYear())))
    .sort((left, right) => right - left)
    .map((year) => ({ value: String(year), label: String(year) }));

  return [
    { value: DEFAULT_PERIOD, label: "За 12 месяцев" },
    ...years,
    { value: "all", label: "За всё время" },
  ];
}

export function getAvailableStatuses(orders: readonly OrderSummary[]): OrderDisplayState[] {
  const present = new Set(orders.map((order) => getOrderDisplayState(order)));
  return ORDER_DISPLAY_STATE_SEQUENCE.filter((state) => present.has(state));
}

function inPeriod(value: string, period: string, now: Date): boolean {
  const time = new Date(value).getTime();
  if (Number.isNaN(time) || time > now.getTime()) return false;
  if (period === "all") return true;

  if (period === DEFAULT_PERIOD) {
    const cutoff = new Date(now.getTime());
    cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);
    return time >= cutoff.getTime();
  }

  if (/^\d{4}$/.test(period)) {
    return new Date(time).getUTCFullYear() === Number(period);
  }

  return false;
}

export function filterOrders(
  orders: readonly OrderSummary[],
  filters: OrderFilterState,
  now: Date = new Date(),
): OrderSummary[] {
  const selected = new Set(filters.statuses);
  return orders.filter((order) => {
    const state = getOrderDisplayState(order);
    if (filters.hideCancelled && state === "cancelled") return false;
    if (selected.size > 0 && !selected.has(state)) return false;
    return inPeriod(order.createdAt, filters.period, now);
  });
}

export function getStatusCounts(
  orders: readonly OrderSummary[],
  filters: OrderFilterState,
  now: Date = new Date(),
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const state of getAvailableStatuses(orders)) counts[state] = 0;
  for (const order of orders) {
    const state = getOrderDisplayState(order);
    if (filters.hideCancelled && state === "cancelled") continue;
    if (!inPeriod(order.createdAt, filters.period, now)) continue;
    counts[state] = (counts[state] ?? 0) + 1;
  }
  return counts;
}
