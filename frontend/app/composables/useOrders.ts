import type { OrderSummary } from "~/types/order";

export async function useOrders() {
  const api = useDemoApiContext();
  const { data, error, pending, refresh } = await useAsyncData<OrderSummary[]>(
    "orders",
    () => $fetch<OrderSummary[]>("/api/orders", { baseURL: api.baseURL, headers: api.headers }),
    { default: () => [] },
  );

  return { orders: data, error, pending, refresh };
}
