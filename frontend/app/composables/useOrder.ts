import type { DemoScenario, EditPayload, Order } from "~/types/order";

type SessionContext = { demoSessionId?: string };

/**
 * Loads the order for this browser sandbox and exposes the three mutations
 * supported by the prototype: scenario switch, order edit and demo payment.
 */
export async function useOrder() {
  const config = useRuntimeConfig();
  const internalBase = import.meta.server ? String(config.apiInternalOrigin) : undefined;

  const serverHeaders: Record<string, string> = {};
  if (import.meta.server) {
    const event = useRequestEvent();
    const sessionId = (event?.context as SessionContext | undefined)?.demoSessionId;
    if (sessionId) serverHeaders["x-demo-session"] = sessionId;
  }

  // Start both async tasks before the first await: awaiting resets the Nuxt
  // instance context, and composables must be created inside that context.
  const orderTask = useAsyncData<Order | null>(
    "order",
    () => $fetch<Order>("/api/orders/853933", { baseURL: internalBase, headers: serverHeaders }),
    { default: () => null },
  );
  const scenariosTask = useAsyncData<DemoScenario[]>("demo-scenarios", () =>
    $fetch<DemoScenario[]>("/api/demo/scenarios", { baseURL: internalBase }),
    { default: () => [] },
  );

  const { data: order, error, pending, refresh } = await orderTask;
  const { data: scenarios } = await scenariosTask;

  async function applyScenario(key: string): Promise<Order> {
    const next = await $fetch<Order>("/api/demo/scenarios/apply", {
      method: "POST",
      body: { key },
    });
    order.value = next;
    return next;
  }

  async function saveOrderChanges(payload: EditPayload): Promise<Order> {
    const next = await $fetch<Order>("/api/orders/853933/items", {
      method: "PATCH",
      body: payload,
    });
    order.value = next;
    return next;
  }

  async function demoPay(expectedRevision: number): Promise<Order> {
    const next = await $fetch<Order>("/api/orders/853933/demo-pay", {
      method: "POST",
      body: { expectedRevision },
    });
    order.value = next;
    return next;
  }

  return { order, error, pending, refresh, scenarios, applyScenario, saveOrderChanges, demoPay };
}
