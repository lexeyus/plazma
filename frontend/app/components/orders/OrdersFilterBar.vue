<script setup lang="ts">
import type { OrderDisplayState } from "~/types/order";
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
  <section class="order-filters" aria-label="Фильтры заказов">
    <div class="order-filters__row">
      <UPopover v-model:open="popoverOpen" :ui="{ content: 'w-[min(22rem,calc(100vw-24px))] p-0' }">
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
          <div class="status-popover">
            <header class="status-popover__head">
              <h2>Статус заявки</h2>
              <p>Можно выбрать несколько</p>
            </header>

            <ul class="status-options" aria-label="Статусы заявок">
              <li v-for="state in statusOptions" :key="state">
                <button
                  type="button"
                  role="checkbox"
                  class="status-option"
                  :aria-checked="statuses.includes(state)"
                  @click="toggleStatus(state)"
                >
                  <span class="status-option__check" aria-hidden="true">
                    <UIcon v-if="statuses.includes(state)" name="i-lucide-check" />
                  </span>
                  <span class="status-option__icon" :data-tone="ORDER_STATE_META[state].tone" aria-hidden="true">
                    <OrderStatusIcon :state="state" />
                  </span>
                  <span class="status-option__label">{{ ORDER_STATE_META[state].label }}</span>
                  <span class="status-option__count">{{ statusCounts[state] ?? 0 }}</span>
                </button>
              </li>
            </ul>

            <footer class="status-popover__foot">
              <button type="button" class="status-popover__clear" @click="statuses = []">Сбросить выбор</button>
              <UButton color="primary" size="sm" label="Готово" @click="popoverOpen = false" />
            </footer>
          </div>
        </template>
      </UPopover>

      <span class="order-filters__separator" aria-hidden="true" />

      <div class="period-filter" role="group" aria-label="Период заявок">
        <button
          v-for="option in props.periodOptions"
          :key="option.value"
          type="button"
          class="period-chip"
          :class="{ 'is-active': period === option.value }"
          :aria-pressed="period === option.value"
          @click="period = option.value"
        >
          {{ option.label }}
        </button>
      </div>

      <button
        type="button"
        class="cancelled-switch"
        role="switch"
        :aria-checked="hideCancelled"
        @click="hideCancelled = !hideCancelled"
      >
        <span class="cancelled-switch__track" aria-hidden="true"><span class="cancelled-switch__knob" /></span>
        <span>Скрыть отменённые</span>
      </button>
    </div>

    <div class="order-filters__summary">
      <p aria-live="polite">
        Показано <strong>{{ visibleCount }}</strong> из {{ totalCount }}
      </p>
      <button v-if="activeFilterCount > 0" type="button" class="order-filters__reset" @click="clearFilters">
        <UIcon name="i-lucide-rotate-ccw" aria-hidden="true" />
        Сбросить фильтры
      </button>
    </div>
  </section>
</template>

<style scoped>
.order-filters {
  margin-top: 22px;
  padding: 15px 17px 12px;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.82);
  box-shadow: 0 10px 28px -32px rgba(15, 35, 75, 0.3);
}

.order-filters__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
}

.order-filters__separator {
  width: 1px;
  height: 25px;
  flex: 0 0 auto;
  background: var(--line);
}

.period-filter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.period-chip {
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: 10px;
  color: var(--text-muted);
  background: transparent;
  font: inherit;
  font-size: 0.76rem;
  font-weight: 580;
  line-height: 1.3;
  white-space: nowrap;
  transition: color 140ms ease, background 140ms ease, border-color 140ms ease;
}

.period-chip:hover {
  color: var(--brand-strong);
  background: var(--brand-softer);
}

.period-chip.is-active {
  border-color: #c6dcfb;
  color: var(--brand-strong);
  background: var(--brand-soft);
  font-weight: 670;
}

.cancelled-switch {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  padding: 5px 3px;
  border: 0;
  color: var(--text-muted);
  background: transparent;
  font: inherit;
  font-size: 0.77rem;
  font-weight: 560;
  line-height: 1.35;
  text-align: left;
  white-space: nowrap;
}

.cancelled-switch:hover {
  color: var(--text-strong);
}

.cancelled-switch__track {
  display: flex;
  width: 34px;
  height: 20px;
  flex: 0 0 auto;
  align-items: center;
  padding: 2px;
  border: 1px solid #cbd8e8;
  border-radius: 999px;
  background: #edf2f8;
  transition: background 150ms ease, border-color 150ms ease;
}

.cancelled-switch__knob {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 4px rgba(15, 35, 75, 0.22);
  transition: transform 150ms ease;
}

.cancelled-switch[aria-checked="true"] {
  color: var(--brand-strong);
}

.cancelled-switch[aria-checked="true"] .cancelled-switch__track {
  border-color: var(--brand);
  background: var(--brand);
}

.cancelled-switch[aria-checked="true"] .cancelled-switch__knob {
  transform: translateX(14px);
}

.order-filters__summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  min-height: 25px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--line-soft);
  color: var(--text-faint);
  font-size: 0.73rem;
}

.order-filters__summary p {
  margin: 0;
}

.order-filters__summary strong {
  color: var(--text-base);
  font-weight: 660;
}

.order-filters__reset {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 0;
  border: 0;
  color: var(--brand-strong);
  background: transparent;
  font: inherit;
  font-size: 0.73rem;
  font-weight: 610;
}

.order-filters__reset :deep(svg) {
  width: 13px;
  height: 13px;
}

.order-filters__reset:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.status-popover {
  padding: 17px 15px 13px;
}

.status-popover__head {
  padding: 0 4px 11px;
  border-bottom: 1px solid var(--line-soft);
}

.status-popover__head h2 {
  margin: 0;
  color: var(--text-strong);
  font-size: 0.96rem;
  font-weight: 660;
  letter-spacing: -0.015em;
}

.status-popover__head p {
  margin: 4px 0 0;
  color: var(--text-faint);
  font-size: 0.71rem;
}

.status-options {
  display: grid;
  gap: 3px;
  max-height: clamp(170px, calc(100dvh - 520px), 390px);
  margin: 9px 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.status-option {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 9px;
  padding: 7px 8px;
  border: 0;
  border-radius: 11px;
  color: var(--text-base);
  background: transparent;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 560;
  line-height: 1.3;
  text-align: left;
  transition: background 130ms ease;
}

.status-option:hover {
  background: var(--brand-softer);
}

.status-option[aria-checked="true"] {
  background: var(--brand-soft);
  color: var(--brand-strong);
  font-weight: 640;
}

.status-option__check {
  display: grid;
  width: 18px;
  height: 18px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid #c5d4e5;
  border-radius: 6px;
  background: #fff;
}

.status-option[aria-checked="true"] .status-option__check {
  border-color: var(--brand);
  color: #fff;
  background: var(--brand);
}

.status-option__check :deep(svg) {
  width: 12px;
  height: 12px;
  stroke-width: 3;
}

.status-option__icon {
  display: grid;
  width: 27px;
  height: 27px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 8px;
  color: var(--text-muted);
  background: #f2f6fb;
}

.status-option__icon :deep(svg) {
  width: 17px;
  height: 17px;
}

.status-option__icon[data-tone="primary"] { color: var(--brand-strong); background: var(--brand-soft); }
.status-option__icon[data-tone="success"] { color: var(--success); background: var(--success-soft); }
.status-option__icon[data-tone="warning"] { color: var(--warning); background: var(--warning-soft); }
.status-option__icon[data-tone="error"] { color: var(--danger); background: var(--danger-soft); }
.status-option__icon[data-tone="info"] { color: #176a93; background: #e9f7fc; }

.status-option__label {
  min-width: 0;
  flex: 1;
}

.status-option__count {
  min-width: 19px;
  color: var(--text-faint);
  font-family: var(--font-mono);
  font-size: 0.65rem;
  text-align: right;
}

.status-popover__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 11px;
  border-top: 1px solid var(--line-soft);
}

.status-popover__clear {
  padding: 4px 2px;
  border: 0;
  color: var(--text-muted);
  background: transparent;
  font: inherit;
  font-size: 0.74rem;
  font-weight: 600;
  text-decoration: underline;
  text-decoration-color: rgba(93, 111, 136, 0.4);
  text-underline-offset: 3px;
}

.status-popover__clear:hover {
  color: var(--brand-strong);
}

@media (max-width: 1120px) {
  .order-filters__separator {
    display: none;
  }

  .cancelled-switch {
    margin-left: 0;
  }
}

@media (max-width: 640px) {
  .order-filters {
    padding: 13px 12px 10px;
    border-radius: 18px;
  }

  .order-filters__row {
    gap: 9px;
  }

  .period-filter {
    flex-wrap: wrap;
    width: 100%;
    margin-inline: -2px;
    padding: 2px 2px 4px;
  }

  .period-chip {
    padding: 7px 9px;
  }

  .cancelled-switch {
    margin-left: 0;
  }
}
</style>
