import type {
  ClarificationDraft,
  ClarificationOption,
  ConfirmClarificationPayload,
  Order,
  OrderItem,
} from "~/types/order";

export function getClarificationItems(order: Pick<Order, "items">): OrderItem[] {
  return order.items.filter((item) => item.status === "clarification");
}

export function getSelectedClarificationOption(
  item: OrderItem,
  draft: ClarificationDraft,
): ClarificationOption | null {
  const choice = draft[item.position];
  if (typeof choice !== "number") return null;
  return item.clarificationOptions.find((option) => option.id === choice) ?? null;
}

export function getClarificationLineTotal(
  item: OrderItem,
  draft: ClarificationDraft,
): number | null {
  if (item.status !== "clarification") return item.lineTotalKopecks;
  const option = getSelectedClarificationOption(item, draft);
  return option ? option.unitPriceKopecks * item.quantity : null;
}

export function getPreviewTotalKopecks(order: Order, draft: ClarificationDraft): number {
  let total = order.totalKopecks;
  for (const item of getClarificationItems(order)) {
    const option = getSelectedClarificationOption(item, draft);
    if (option) total += option.unitPriceKopecks * item.quantity;
  }
  return total;
}

export interface ClarificationProgress {
  selected: number;
  total: number;
  remaining: number;
  complete: boolean;
}

export function getClarificationProgress(
  order: Order,
  draft: ClarificationDraft,
): ClarificationProgress {
  const items = getClarificationItems(order);
  const selected = items.filter((item) => draft[item.position] !== undefined).length;
  return {
    selected,
    total: items.length,
    remaining: items.length - selected,
    complete: items.length > 0 && selected === items.length,
  };
}

export function canConfirmClarification(order: Order, draft: ClarificationDraft): boolean {
  return order.workflowStatus === "clarification" && getClarificationProgress(order, draft).complete;
}

export function toClarificationPayload(
  order: Order,
  draft: ClarificationDraft,
): ConfirmClarificationPayload {
  return {
    expectedRevision: order.offerRevision,
    choices: getClarificationItems(order).map((item) => {
      const choice = draft[item.position];
      return {
        position: item.position,
        optionId: typeof choice === "number" ? choice : null,
      };
    }),
  };
}

export interface OrderItemGroups {
  attention: OrderItem[];
  included: OrderItem[];
  excluded: OrderItem[];
}

/** The UI shows clarification rows first and all non-included rows at the bottom. */
export function groupOrderItems(order: Pick<Order, "items">): OrderItemGroups {
  return {
    attention: order.items.filter((item) => item.status === "clarification"),
    included: order.items.filter((item) => item.status === "matched"),
    excluded: order.items.filter((item) =>
      ["pending", "not_offered", "removed"].includes(item.status),
    ),
  };
}
