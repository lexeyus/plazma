<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import {
  DEFAULT_PERIOD,
  buildPeriodOptions,
  filterOrders,
  getAvailableStatuses,
  getStatusCounts,
  type OrderFilterState,
} from "~/utils/orderFilters";
import { pluralizeRu } from "~/utils/money";

const route = useRoute();
const router = useRouter();
const { orders, error, pending, refresh } = await useOrders();

const hydrated = ref(false);
onMounted(() => {
  hydrated.value = true;
});

const now = new Date();
const periodOptions = computed(() => buildPeriodOptions(orders.value));
const statusOptions = computed(() => getAvailableStatuses(orders.value));

function firstQuery(value: unknown): string {
  if (Array.isArray(value)) return String(value[0] ?? "");
  return typeof value === "string" ? value : "";
}

function initialPeriod(): string {
  const raw = firstQuery(route.query.period);
  return periodOptions.value.some((option) => option.value === raw) ? raw : DEFAULT_PERIOD;
}

const requestedStatuses = firstQuery(route.query.status).split(",").filter(Boolean);
const initialStatuses = statusOptions.value.filter((state) => requestedStatuses.includes(state));

const filters = reactive<OrderFilterState>({
  statuses: initialStatuses,
  period: initialPeriod(),
  hideCancelled: firstQuery(route.query.hideCancelled) === "1",
});

const filteredOrders = computed(() => filterOrders(orders.value, filters, now));
const statusCounts = computed(() => getStatusCounts(orders.value, filters, now));

const hasActiveFilters = computed(
  () => filters.statuses.length > 0 || filters.period !== DEFAULT_PERIOD || filters.hideCancelled,
);

function resetFilters(): void {
  filters.statuses = [];
  filters.period = DEFAULT_PERIOD;
  filters.hideCancelled = false;
}

watch(
  filters,
  () => {
    const query = { ...route.query };
    delete query.status;
    delete query.period;
    delete query.hideCancelled;
    if (filters.statuses.length > 0) query.status = filters.statuses.join(",");
    if (filters.period !== DEFAULT_PERIOD) query.period = filters.period;
    if (filters.hideCancelled) query.hideCancelled = "1";
    void router.replace({ query });
  },
  { deep: true },
);

useHead({
  title: "Заказы — Кабинет покупателя",
  meta: [
    {
      name: "description",
      content: "Список заявок покупателя: статусы, товары, суммы и счета.",
    },
  ],
});
</script>

<template>
  <div class="min-w-0" data-testid="orders-page" :data-hydrated="hydrated ? 'true' : 'false'">
    <header class="pt-6 max-sm:pt-4">
      <div class="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <h1 class="m-0 text-4xl font-bold tracking-tight text-highlighted sm:text-5xl">Заказы</h1>
        <span v-if="orders.length" class="text-xs font-medium whitespace-nowrap text-dimmed">
          {{ orders.length }} {{ pluralizeRu(orders.length, ["заявка", "заявки", "заявок"]) }}
        </span>
      </div>
    </header>

    <AppStatePanel
      v-if="error"
      role="alert"
      icon="i-lucide-cloud-off"
      title="Не удалось загрузить заказы"
      description="Сервис не ответил. Проверьте соединение и попробуйте ещё раз — данные демо-сессии сохранятся."
    >
      <template #actions>
        <UButton
          color="primary"
          icon="i-lucide-refresh-cw"
          label="Повторить"
          :loading="pending"
          @click="refresh()"
        />
      </template>
    </AppStatePanel>

    <template v-else>
      <OrdersFilterBar
        v-model:statuses="filters.statuses"
        v-model:period="filters.period"
        v-model:hide-cancelled="filters.hideCancelled"
        :status-options="statusOptions"
        :period-options="periodOptions"
        :status-counts="statusCounts"
        :visible-count="filteredOrders.length"
        :total-count="orders.length"
      />

      <div
        v-if="filteredOrders.length"
        class="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,390px),1fr))] gap-4 max-sm:mt-3.5 max-sm:gap-3"
        aria-label="Список заказов"
      >
        <OrderCard v-for="order in filteredOrders" :key="order.number" :order="order" />
      </div>

      <AppStatePanel
        v-else-if="orders.length"
        icon="i-lucide-search-x"
        title="По выбранным фильтрам заявок нет"
        description="Измените статус или период. Все отменённые заявки можно снова показать, выключив переключатель."
        aria-live="polite"
        data-testid="filter-empty-state"
      >
        <template #actions>
          <UButton
            v-if="hasActiveFilters"
            color="primary"
            icon="i-lucide-rotate-ccw"
            label="Сбросить фильтры"
            @click="resetFilters"
          />
        </template>
      </AppStatePanel>

      <AppStatePanel
        v-else-if="pending"
        loading
        icon="i-lucide-loader-circle"
        title="Загружаем заказы…"
        aria-live="polite"
      />

      <AppStatePanel
        v-else
        icon="i-lucide-clipboard-list"
        title="Заказов пока нет"
        description="Новые заявки появятся здесь."
      />
    </template>
  </div>
</template>
