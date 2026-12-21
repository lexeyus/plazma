import type { ConfirmClarificationPayload, EditPayload, Order } from "~/types/order";
import type { MaybeRefOrGetter } from "vue";
import { computed, toValue } from "vue";

/** Load one request and expose its edit and demo-payment mutations. */
export async function useOrder(numberSource: MaybeRefOrGetter<string>) {
  const number = computed(() => String(toValue(numberSource)));
  const api = useDemoApiContext();
  const { data: order, error, pending, refresh } = await useAsyncData<Order | null>(
    () => `order-${number.value}`,
    () =>
      $fetch<Order>(`/api/orders/${encodeURIComponent(number.value)}`, {
        baseURL: api.baseURL,
        headers: api.headers,
      }),
    { default: () => null },
  );

  async function saveOrderChanges(payload: EditPayload): Promise<Order> {
    if (!order.value) throw new Error("Заявка не загружена");
    const next = await $fetch<Order>(
      `/api/orders/${encodeURIComponent(order.value.number)}/items`,
      {
        method: "PATCH",
        body: payload,
        baseURL: api.baseURL,
        headers: api.headers,
      },
    );
    order.value = next;
    clearNuxtData("orders");
    return next;
  }

  async function cancelOrder(expectedRevision: number): Promise<Order> {
    if (!order.value) throw new Error("Заявка не загружена");
    const next = await $fetch<Order>(
      `/api/orders/${encodeURIComponent(order.value.number)}/cancel`,
      {
        method: "POST",
        body: { expectedRevision },
        baseURL: api.baseURL,
        headers: api.headers,
      },
    );
    order.value = next;
    clearNuxtData("orders");
    return next;
  }

  async function demoPay(expectedRevision: number): Promise<Order> {
    if (!order.value) throw new Error("Заявка не загружена");
    const next = await $fetch<Order>(
      `/api/orders/${encodeURIComponent(order.value.number)}/demo-pay`,
      {
        method: "POST",
        body: { expectedRevision },
        baseURL: api.baseURL,
        headers: api.headers,
      },
    );
    order.value = next;
    clearNuxtData("orders");
    return next;
  }

  async function confirmClarification(payload: ConfirmClarificationPayload): Promise<Order> {
    if (!order.value) throw new Error("Заявка не загружена");
    const next = await $fetch<Order>(
      `/api/orders/${encodeURIComponent(order.value.number)}/clarification/confirm`,
      {
        method: "POST",
        body: payload,
        baseURL: api.baseURL,
        headers: api.headers,
      },
    );
    order.value = next;
    clearNuxtData("orders");
    return next;
  }

  return { order, error, pending, refresh, saveOrderChanges, cancelOrder, demoPay, confirmClarification };
}