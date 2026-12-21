<script setup lang="ts">
import type { OrderDisplayState, UiColor } from "~/types/order";
import type { PeriodOption } from "~/utils/orderFilters";
import { ORDER_STATE_META } from "~/utils/workflow";

const statuses = defineModel<OrderDisplayState[]>("statuses", { required: true });
const period = defineModel<string>("period", { required: true });
const hideCancelled = defineModel<boolean>("hideCancelled", { required: true });

const props = defineProps<{
  statusOptions: OrderDisplayState[];
  periodOptions: PeriodOption[];
  statusCounts: Record<string, number>;
  visibleCount: number;
  totalCount: number;
}>();

const popoverOpen = ref(false);

const toneClasses: Record<UiColor, string> = {
  primary: "bg-primary/10 text-primary",
  secondary: "bg-secondary/10 text-secondary",
  success: "bg-success/10 text-success",
  info: "bg-info/10 text-info",
  warning: "bg-warning/10 text-warning",
  error: "bg-error/10 text-error",
  neutral: "bg-elevated text-muted",
};

const activeFilterCount = computed(
  () => statuses.value.length + (period.value === "12m" ? 0 : 1) + (hideCancelled.value ? 1 : 0),
);

const selectedText = computed(() => {
  if (statuses.value.length === 0) return "Все статусы";
  if (statuses.value.length === 1) {
    const state = statuses.value[0] as OrderDisplayState;
    return `Статус: ${ORDER_STATE_META[state].label}`;
  }
  return `Статус · ${statuses.value.length}`;
});

function toggleStatus(state: OrderDisplayState): void {
  statuses.value = statuses.value.includes(state)
    ? statuses.value.filter((item) => item !== state)
    : [...statuses.value, state];
}

function clearFilters(): void {
  statuses.value = [];
  period.value = "12m";
  hideCancelled.value = false;
}
</script>

<template>
  <section
    class="mt-5 rounded-2xl border border-default bg-default/80 p-3.5 shadow-xs max-sm:rounded-2xl max-sm:p-3"
    aria-label="Фильтры заказов"
    data-testid="order-filters"
  >
    <div class="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 max-sm:gap-2.5">
      <UPopover
        v-model:open="popoverOpen"
        :ui="{ content: 'w-[min(22rem,calc(100vw-24px))]' }"
      >
        <UButton
          color="neutral"
          :variant="statuses.length ? 'soft' : 'outline'"
          icon="i-lucide-list-filter"
          :trailing-icon="statuses.length ? 'i-lucide-check' : 'i-lucide-chevron-down'"
          :label="selectedText"
          :aria-label="`Фильтр по статусу. ${selectedText}`"
          aria-haspopup="dialog"
          data-testid="status-filter-button"
        />

        <template #content>
          <div class="p-4">
            <header class="border-b border-muted px-1 pb-3">
              <h2 class="m-0 text-base font-semibold tracking-tight text-highlighted">Статус заявки</h2>
              <p class="mt-1 mb-0 text-xs text-dimmed">Можно выбрать несколько</p>
            </header>

            <ul class="my-2 grid max-h-[clamp(170px,calc(100dvh-520px),390px)] gap-1 overflow-y-auto" aria-label="Статусы заявок">
              <li v-for="state in statusOptions" :key="state">
                <UCheckbox
                  :model-value="statuses.includes(state)"
                  :ui="{ root: 'w-full rounded-xl px-2 py-1.5 hover:bg-elevated/60', container: 'mt-0.5', wrapper: 'min-w-0 flex-1', label: 'block w-full' }"
                  @update:model-value="toggleStatus(state)"
                >
                  <template #label>
                    <span class="flex min-w-0 items-center gap-2.5">
                      <span
                        class="grid size-7 flex-none place-items-center rounded-lg"
                        :class="toneClasses[ORDER_STATE_META[state].tone]"
                        aria-hidden="true"
                      >
                        <OrderStatusIcon :state="state" class="size-4" />
                      </span>
                      <span class="min-w-0 flex-1 text-sm text-default">{{ ORDER_STATE_META[state].label }}</span>
                      <span class="font-mono text-xs tabular-nums text-dimmed">{{ statusCounts[state] ?? 0 }}</span>
                    </span>
                  </template>
                </UCheckbox>
              </li>
            </ul>

            <footer class="flex items-center justify-between gap-3 border-t border-muted pt-3">
              <UButton
                color="neutral"
                variant="link"
                size="sm"
                label="Сбросить выбор"
                @click="statuses = []"
              />
              <UButton color="primary" size="sm" label="Готово" @click="popoverOpen = false" />
            </footer>
          </div>
        </template>
      </UPopover>

      <span class="h-6 w-px bg-default max-xl:hidden" aria-hidden="true" />

      <div class="flex min-w-0 flex-wrap items-center gap-1.5 max-sm:w-full" role="group" aria-label="Период заявок">
        <UButton
          v-for="option in props.periodOptions"
          :key="option.value"
          size="sm"
          :color="period === option.value ? 'primary' : 'neutral'"
          :variant="period === option.value ? 'soft' : 'ghost'"
          :aria-pressed="period === option.value"
          :label="option.label"
          @click="period = option.value"
        />
      </div>

      <USwitch
        v-model="hideCancelled"
        label="Скрыть отменённые"
        color="primary"
        size="sm"
        class="ms-auto max-xl:ms-0"
      />
    </div>

    <div
      class="mt-2.5 flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-muted pt-2.5 text-xs text-dimmed"
    >
      <p class="m-0" aria-live="polite" data-testid="filters-summary">
        Показано <strong class="font-semibold text-default">{{ visibleCount }}</strong> из {{ totalCount }}
      </p>
      <UButton
        v-if="activeFilterCount > 0"
        color="primary"
        variant="link"
        size="xs"
        icon="i-lucide-rotate-ccw"
        label="Сбросить фильтры"
        @click="clearFilters"
      />
    </div>
  </section>
</template>
