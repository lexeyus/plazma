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
  <div class="orders-page" :data-hydrated="hydrated ? 'true' : 'false'">
    <header class="orders-heading rise-in">
      <p class="eyebrow">Кабинет покупателя</p>
      <div class="orders-heading__row">
        <h1>Заказы</h1>
        <span v-if="orders.length" class="orders-heading__count">
          {{ orders.length }} {{ pluralizeRu(orders.length, ["заявка", "заявки", "заявок"]) }}
        </span>
      </div>
      <p class="orders-heading__lead">
        Следите за подбором товаров, проверяйте предложения и скачивайте счета в одном месте.
      </p>
    </header>

    <section v-if="error" class="surface-card load-error" role="alert">
      <div class="load-error__icon" aria-hidden="true"><UIcon name="i-lucide-cloud-off" /></div>
      <h2>Не удалось загрузить заказы</h2>
      <p>Сервис не ответил. Проверьте соединение и попробуйте ещё раз — данные демо-сессии сохранятся.</p>
      <UButton
        color="primary"
        icon="i-lucide-refresh-cw"
        label="Повторить"
        :loading="pending"
        @click="refresh()"
      />
    </section>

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

      <div v-if="filteredOrders.length" class="orders-grid" aria-label="Список заказов">
        <OrderCard v-for="order in filteredOrders" :key="order.number" :order="order" />
      </div>

      <section v-else-if="orders.length" class="surface-card empty-state" aria-live="polite">
        <span class="empty-state__icon" aria-hidden="true"><UIcon name="i-lucide-search-x" /></span>
        <h2>По выбранным фильтрам заявок нет</h2>
        <p>Измените статус или период. Все отменённые заявки можно снова показать, выключив переключатель.</p>
        <UButton
          v-if="hasActiveFilters"
          color="primary"
          icon="i-lucide-rotate-ccw"
          label="Сбросить фильтры"
          @click="resetFilters"
        />
      </section>

      <div v-else-if="pending" class="loading-block" aria-live="polite">
        <UIcon name="i-lucide-loader-circle" class="loading-block__spinner" aria-hidden="true" />
        <span>Загружаем заказы…</span>
      </div>

      <section v-else class="surface-card empty-state">
        <h2>Заказов пока нет</h2>
        <p>Новые заявки появятся здесь.</p>
      </section>
    </template>
  </div>
</template>

<style scoped>
.orders-page {
  min-width: 0;
}

.orders-heading {
  padding-top: 24px;
}

.orders-heading__row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 16px;
  margin-top: 5px;
}

.orders-heading h1 {
  margin: 0;
  color: var(--text-strong);
  font-size: clamp(2.15rem, 4.8vw, 3.35rem);
  font-weight: 680;
  letter-spacing: -0.05em;
  line-height: 1.05;
}

.orders-heading__count {
  color: var(--text-faint);
  font-size: 0.78rem;
  font-weight: 560;
  white-space: nowrap;
}

.orders-heading__lead {
  max-width: 62ch;
  margin: 10px 0 0;
  color: var(--text-muted);
  font-size: 0.97rem;
  line-height: 1.55;
}

.orders-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 390px), 1fr));
  gap: 16px;
  margin-top: 18px;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 9px;
  margin-top: 18px;
  padding: 31px;
}

.empty-state__icon {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 13px;
  color: var(--brand-strong);
  background: var(--brand-soft);
}

.empty-state__icon :deep(svg) {
  width: 21px;
  height: 21px;
}

.empty-state h2 {
  margin: 3px 0 0;
  color: var(--text-strong);
  font-size: 1.26rem;
  font-weight: 650;
  letter-spacing: -0.025em;
}

.empty-state p {
  max-width: 54ch;
  margin: 0 0 7px;
  color: var(--text-muted);
  font-size: 0.88rem;
  line-height: 1.55;
}

.load-error {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  max-width: 650px;
  margin-top: 28px;
  padding: 30px;
}

.load-error__icon {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 13px;
  color: var(--brand-strong);
  background: var(--brand-soft);
}

.load-error__icon :deep(svg) {
  width: 22px;
  height: 22px;
}

.load-error h2 {
  margin: 0;
  color: var(--text-strong);
  font-size: 1.46rem;
  font-weight: 650;
  letter-spacing: -0.03em;
}

.load-error p {
  margin: 0 0 7px;
  color: var(--text-muted);
  font-size: 0.9rem;
  line-height: 1.5;
}

.loading-block {
  display: flex;
  min-height: 32vh;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--text-muted);
  font-size: 0.95rem;
}

.loading-block__spinner {
  width: 20px;
  height: 20px;
  animation: spin 850ms linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 640px) {
  .orders-heading {
    padding-top: 18px;
  }

  .orders-heading__lead {
    margin-top: 8px;
    font-size: 0.9rem;
  }

  .orders-grid {
    gap: 12px;
    margin-top: 14px;
  }

  .empty-state {
    padding: 24px 20px;
  }

  .load-error {
    padding: 24px 20px;
  }
}
</style>
