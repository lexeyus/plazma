import type {
  DraftRow,
  EditPayload,
  Order,
  OrderDisplayState,
  PaymentStatus,
  UiColor,
  WorkflowStatus,
} from "~/types/order";
import { pluralizeRu } from "./money";

export const WORKFLOW_LABELS: Record<WorkflowStatus, string> = {
  received: "Заявка получена",
  sourcing: "Подбираем товары",
  clarification: "Нужно уточнение",
  offer_ready: "Предложение готово",
  processing: "Заказ в работе",
  shipped: "Отгружено",
  completed: "Завершено",
  cancelled: "Отменено",
};

export const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Не оплачено",
  processing: "Платёж обрабатывается",
  paid: "Оплачено",
  failed: "Ошибка оплаты",
  refunded: "Возврат",
};

export const PAYMENT_TONES: Record<PaymentStatus, UiColor> = {
  unpaid: "warning",
  processing: "info",
  paid: "success",
  failed: "error",
  refunded: "neutral",
};

export interface OrderStateMeta {
  label: string;
  icon: string;
  tone: UiColor;
  animated: boolean;
}

/** Buyer-facing states: payment details refine an unpaid-ready request for lists. */
export const ORDER_STATE_META: Record<OrderDisplayState, OrderStateMeta> = {
  received: { label: "Заявка получена", icon: "i-lucide-inbox", tone: "neutral", animated: false },
  sourcing: { label: "Подбираем товары", icon: "i-lucide-search", tone: "primary", animated: true },
  clarification: {
    label: "Нужно уточнение",
    icon: "i-lucide-message-circle-question-mark",
    tone: "warning",
    animated: false,
  },
  offer_ready: { label: "Предложение готово", icon: "i-lucide-file-check-2", tone: "primary", animated: false },
  payment_processing: {
    label: "Платёж обрабатывается",
    icon: "i-lucide-hourglass",
    tone: "info",
    animated: false,
  },
  payment_failed: { label: "Ошибка оплаты", icon: "i-lucide-circle-alert", tone: "error", animated: false },
  processing: { label: "Заказ в работе", icon: "i-lucide-boxes", tone: "info", animated: false },
  shipped: { label: "Отгружено", icon: "i-lucide-truck", tone: "success", animated: true },
  completed: { label: "Завершено", icon: "i-lucide-circle-check-big", tone: "success", animated: false },
  cancelled: { label: "Отменено", icon: "i-lucide-circle-slash", tone: "neutral", animated: false },
};

export const ORDER_DISPLAY_STATE_SEQUENCE: OrderDisplayState[] = [
  "received",
  "sourcing",
  "clarification",
  "offer_ready",
  "payment_processing",
  "payment_failed",
  "processing",
  "shipped",
  "completed",
  "cancelled",
];

export function getOrderDisplayState(order: Pick<Order, "workflowStatus" | "paymentStatus">): OrderDisplayState {
  if (order.workflowStatus === "offer_ready") {
    if (order.paymentStatus === "processing") return "payment_processing";
    if (order.paymentStatus === "failed") return "payment_failed";
  }
  return order.workflowStatus;
}

/** Before payment show the whole picture (9/10); after payment only the processed count remains. */
export function getProcessedCountLabel(
  order: Pick<Order, "paymentStatus" | "matchedCount" | "totalCount">,
): string {
  return order.paymentStatus === "paid" ? String(order.matchedCount) : `${order.matchedCount}/${order.totalCount}`;
}

export type TimelineState = "done" | "current" | "upcoming";

export interface TimelineStep {
  key: OrderDisplayState;
  label: string;
  state: TimelineState;
}

const MAIN_STEPS: Array<Pick<TimelineStep, "key" | "label">> = [
  { key: "received", label: "Заявка получена" },
  { key: "sourcing", label: "Подбираем товары" },
  { key: "offer_ready", label: "Предложение готово" },
  { key: "processing", label: "Заказ в работе" },
  { key: "shipped", label: "Отгружено" },
  { key: "completed", label: "Завершено" },
];

export function getTimeline(order: Order): TimelineStep[] {
  if (order.workflowStatus === "cancelled") return [];

  if (order.workflowStatus === "clarification") {
    return [
      { ...MAIN_STEPS[0]!, state: "done" },
      { ...MAIN_STEPS[1]!, state: "done" },
      { key: "clarification", label: "Нужно уточнение", state: "current" },
      ...MAIN_STEPS.slice(2).map((step) => ({ ...step, state: "upcoming" as const })),
    ];
  }

  const index = MAIN_STEPS.findIndex((step) => step.key === order.workflowStatus);
  return MAIN_STEPS.map((step, stepIndex) => ({
    ...step,
    state: stepIndex < index ? "done" : stepIndex === index ? "current" : "upcoming",
  }));
}

export interface HeroContent {
  tag: string;
  title: string;
  description: string;
  next: string;
  tone: UiColor;
  actionRequired: boolean;
}

export function getHeroContent(order: Order): HeroContent {
  const { workflowStatus: status, paymentStatus: payment } = order;

  if (status === "received") {
    return {
      tag: "Заявка принята",
      title: "Заявка получена",
      description: "Мы зафиксировали состав заявки. Скоро начнём подбор товаров.",
      next: "Следующий шаг — подобрать товары и сформировать предложение.",
      tone: "info",
      actionRequired: false,
    };
  }
  if (status === "sourcing") {
    if (order.offerRevision > 0) {
      return {
        tag: "Изменения приняты",
        title: "Подбираем товары",
        description:
          "Изменения приняты. Заново проверяем наличие и цены по новому составу — итог пока предварительный.",
        next: "Когда предложение будет готово, вы сможете проверить новый состав и оплатить счёт.",
        tone: "info",
        actionRequired: false,
      };
    }
    return {
      tag: "Идёт обработка",
      title: "Подбираем товары",
      description:
        order.pendingCount > 0
          ? `Уже оценены ${order.matchedCount} из ${order.totalCount} позиций. Завершаем подбор — сообщим, когда предложение будет готово.`
          : "Завершаем проверку предложения — скоро можно будет перейти к оплате.",
      next: "Когда предложение будет готово, вы сможете проверить состав, изменить заказ и оплатить счёт.",
      tone: "info",
      actionRequired: false,
    };
  }
  if (status === "clarification") {
    const clarificationItems = order.items.filter((item) => item.status === "clarification");
    const clarificationNames = clarificationItems.map((item) => `«${item.clientName}»`).join(", ");
    return {
      tag: "Требуется ваше действие",
      title: "Нужно ваше уточнение",
      description:
        "Есть вопрос по одной из позиций. Проверьте сообщение менеджера — без ответа подбор приостановлен.",
      next: clarificationItems.length
        ? `Уточните ${clarificationItems.length} ${pluralizeRu(clarificationItems.length, ["позицию", "позиции", "позиций"])}: ${clarificationNames}. Для каждой выберите подходящий вариант или «Удалить», затем нажмите «Подтвердить».`
        : "Выберите подходящие варианты и подтвердите их, чтобы сформировать предложение.",
      tone: "warning",
      actionRequired: true,
    };
  }
  if (status === "offer_ready") {
    if (payment === "processing") {
      return {
        tag: "Платёж обрабатывается",
        title: "Предложение готово",
        description: "Платёж уже в обработке. Проверять и менять заказ пока не нужно.",
        next: "После подтверждения платежа заказ перейдёт в работу.",
        tone: "info",
        actionRequired: false,
      };
    }
    if (payment === "paid") {
      return {
        tag: "Оплачено",
        title: "Предложение готово",
        description: "Оплата получена. Передаём заказ в работу.",
        next: "Следующий шаг — сборка и подготовка к отгрузке.",
        tone: "success",
        actionRequired: false,
      };
    }
    if (payment === "failed") {
      return {
        tag: "Оплата не прошла",
        title: "Предложение готово",
        description: "Платёж не прошёл. До оплаты можно изменить заказ или попробовать ещё раз.",
        next: "После успешной оплаты заказ перейдёт в работу.",
        tone: "error",
        actionRequired: true,
      };
    }
    return {
      tag: "Требуется ваше действие",
      title: "Предложение готово",
      description: "Проверьте состав и стоимость. До оплаты можно изменить количество или убрать позиции.",
      next: "После оплаты заказ перейдёт в работу — мы начнём собирать его к отгрузке.",
      tone: "primary",
      actionRequired: true,
    };
  }
  if (status === "processing") {
    return {
      tag: "Оплата получена",
      title: "Заказ в работе",
      description: "Собираем и готовим заказ к отгрузке. Сроки зависят от позиций.",
      next: "Следующий шаг — передадим заказ в доставку.",
      tone: "info",
      actionRequired: false,
    };
  }
  if (status === "shipped") {
    return {
      tag: "В доставке",
      title: "Отгружено",
      description: "Заказ передан в доставку. Сроки получения зависят от позиций заказа.",
      next: "Остался последний шаг — получение заказа.",
      tone: "success",
      actionRequired: false,
    };
  }
  if (status === "completed") {
    return {
      tag: "Готово",
      title: "Завершено",
      description: "Заказ получен, заявка закрыта. Документы остаются доступны.",
      next: "Заявка закрыта. Спасибо, что работаете с нами.",
      tone: "success",
      actionRequired: false,
    };
  }
  return {
    tag: "Отменено",
    title: "Заявка отменена",
    description: "Обработка остановлена до отгрузки. Если это произошло по ошибке — свяжитесь с менеджером.",
    next: "Дальнейшие шаги не требуются.",
    tone: "neutral",
    actionRequired: false,
  };
}

export function getPaymentDescription(order: Order): string {
  if (order.workflowStatus === "cancelled") {
    if (order.paymentStatus === "paid") return "Заказ отменён. Оплата уже получена — возврат будет оформлен автоматически.";
    if (order.paymentStatus === "processing") return "Заказ отменён. Платёж ещё обрабатывается.";
    if (order.paymentStatus === "refunded") return "Заказ отменён. Возврат будет оформлен автоматически.";
    if (order.paymentStatus === "failed") return "Заказ отменён. Оплата не прошла.";
    return "Оплата не требуется: заявка отменена.";
  }
  if (order.paymentStatus === "paid") return "Оплата получена. Спасибо!";
  if (order.paymentStatus === "processing") return "Платёж обрабатывается. Ждём подтверждения — от вас ничего не требуется.";
  if (order.paymentStatus === "failed") return "Платёж не прошёл. Можно попробовать ещё раз или изменить заказ до оплаты.";
  if (order.paymentStatus === "refunded") return "Средства возвращены.";
  if (order.workflowStatus === "offer_ready") return "Счёт готов к оплате. После оплаты заказ перейдёт в работу.";
  if (order.workflowStatus === "received" || order.workflowStatus === "sourcing" || order.workflowStatus === "clarification") {
    return "Сейчас платить не нужно — сначала завершим подбор и подготовим предложение.";
  }
  return "Ожидаем оплату.";
}

export function getCountSummary(order: Order): string {
  if (order.clarificationCount > 0) {
    const parts = [
      `${order.clarificationCount} ${pluralizeRu(order.clarificationCount, ["позиция требует", "позиции требуют", "позиций требуют"])} уточнения`,
    ];
    if (order.notOfferedCount > 0) parts.push(`${order.notOfferedCount} не вошла в предложение`);
    if (order.pendingCount > 0) parts.push(`${order.pendingCount} ${pluralizeRu(order.pendingCount, ["ожидает", "ожидают", "ожидают"])} подбора`);
    return parts.join(" · ");
  }
  if (order.removedCount > 0) {
    const parts = [`${order.matchedCount} ${pluralizeRu(order.matchedCount, ["позиция", "позиции", "позиций"])} в заказе`];
    parts.push(`${order.removedCount} ${pluralizeRu(order.removedCount, ["исключена", "исключены", "исключено"])} вами`);
    if (order.notOfferedCount > 0) parts.push(`${order.notOfferedCount} не вошла в предложение`);
    if (order.pendingCount > 0) parts.push(`${order.pendingCount} ${pluralizeRu(order.pendingCount, ["ожидает", "ожидают", "ожидают"])} подбора`);
    return parts.join(" · ");
  }
  if (order.notOfferedCount > 0) {
    const offered = order.matchedCount;
    const where = ["processing", "shipped", "completed"].includes(order.workflowStatus) ? "в заказе" : "в предложении";
    return `${offered} ${pluralizeRu(offered, ["позиция", "позиции", "позиций"])} ${where} · ${order.notOfferedCount} не вошла в предложение`;
  }
  if (order.pendingCount > 0) {
    return `${order.matchedCount} из ${order.totalCount} ${pluralizeRu(order.totalCount, ["позиции", "позиций", "позиций"])} подобраны · ${order.pendingCount} ${pluralizeRu(order.pendingCount, ["ожидает", "ожидают", "ожидают"])} подбора`;
  }
  return `${order.matchedCount} ${pluralizeRu(order.matchedCount, ["позиция", "позиции", "позиций"])} в заказе`;
}

export function getExcludedSummary(order: Order): string {
  const parts: string[] = [];
  if (order.removedCount > 0) {
    parts.push(
      `${order.removedCount} ${pluralizeRu(order.removedCount, ["исключена", "исключены", "исключено"])} вами`,
    );
  }
  if (order.notOfferedCount > 0) {
    parts.push(
      `${order.notOfferedCount} ${pluralizeRu(order.notOfferedCount, ["не вошла", "не вошли", "не вошли"])} в предложение`,
    );
  }
  if (order.pendingCount > 0) {
    parts.push(
      `${order.pendingCount} ${pluralizeRu(order.pendingCount, ["ожидает", "ожидают", "ожидают"])} подбора`,
    );
  }
  return parts.join(" · ");
}

export function draftFromOrder(order: Order): DraftRow[] {
  return order.items
    .filter((item) => item.unitPriceKopecks !== null && (item.status === "matched" || item.status === "removed"))
    .map((item) => ({
      position: item.position,
      supplierName: item.supplierName ?? item.clientName,
      supplierSku: item.supplierSku,
      unit: item.unit,
      unitPriceKopecks: item.unitPriceKopecks as number,
      originalQuantity: item.quantity,
      originalIncluded: item.status === "matched",
      quantity: item.quantity,
      included: item.status === "matched",
    }));
}

export function draftTotal(rows: DraftRow[]): number {
  return rows.reduce((sum, row) => sum + (row.included ? row.quantity * row.unitPriceKopecks : 0), 0);
}

export function isDraftChanged(rows: DraftRow[]): boolean {
  return rows.some((row) => row.quantity !== row.originalQuantity || row.included !== row.originalIncluded);
}

export function validateDraft(rows: DraftRow[]): string | null {
  if (!rows.some((row) => row.included)) return "В заказе должна остаться хотя бы одна оценённая позиция.";
  for (const row of rows) {
    if (!Number.isInteger(row.quantity)) return "Количество должно быть целым числом.";
    if (row.quantity < 1 || row.quantity > 999) return "Количество должно быть от 1 до 999.";
  }
  return null;
}

export function toEditPayload(order: Order, rows: DraftRow[]): EditPayload {
  return {
    expectedRevision: order.offerRevision,
    items: rows.map((row) => ({ position: row.position, quantity: row.quantity, included: row.included })),
  };
}

export function apiErrorMessage(error: unknown, fallback = "Не удалось выполнить действие. Попробуйте ещё раз."): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: { detail?: unknown } }).data;
    if (data && typeof data.detail === "string") return data.detail;
    if (Array.isArray(data?.detail)) return "Проверьте введённые значения и попробуйте ещё раз.";
  }
  return fallback;
}
