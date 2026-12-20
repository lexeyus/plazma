<script setup lang="ts">
import type { ClarificationDraft, Order } from "~/types/order";
import { canConfirmClarification, getClarificationItems, getClarificationProgress } from "~/utils/clarification";
import { getHeroContent, getOrderDisplayState, getTimeline } from "~/utils/workflow";

const props = defineProps<{
  order: Order;
  draft: ClarificationDraft;
  confirming: boolean;
  confirmError?: string;
}>();
const emit = defineEmits<{ confirm: [] }>();

const timeline = computed(() => getTimeline(props.order));
const hero = computed(() => getHeroContent(props.order));
const displayState = computed(() => getOrderDisplayState(props.order));
const clarificationItems = computed(() => getClarificationItems(props.order));
const clarificationProgress = computed(() => getClarificationProgress(props.order, props.draft));
const confirmationReady = computed(() => canConfirmClarification(props.order, props.draft));
const tooltipText = computed(() => {
  const { remaining } = clarificationProgress.value;
  if (remaining <= 0) return "";
  return `Выберите вариант или «Удалить» для оставшихся позиций: ${remaining}`;
});
const processedPercent = computed(() =>
  props.order.totalCount ? Math.round((props.order.matchedCount / props.order.totalCount) * 100) : 0,
);
</script>

<template>
  <section class="order-progress surface-card rise-in" :data-tone="hero.tone" aria-labelledby="process-title">
    <header class="order-progress__head">
      <h2 id="process-title" class="order-progress__title">Ход обработки</h2>
      <span v-if="order.offerRevision > 0" class="order-progress__revised">
        Изменено вами · редакция {{ order.offerRevision }}
      </span>
    </header>

    <div class="order-progress__body">
      <div v-if="order.workflowStatus === 'cancelled'" class="cancelled-note">
        <UIcon name="i-lucide-circle-slash" aria-hidden="true" />
        <span>Обработка остановлена — активных этапов нет.</span>
      </div>
      <ol v-else class="timeline" aria-label="Этапы обработки заявки">
        <li
          v-for="(step, index) in timeline"
          :key="step.key"
          class="timeline__step"
          :data-state="step.state"
          :data-warning="step.key === 'clarification'"
          :aria-current="step.state === 'current' ? 'step' : undefined"
        >
          <span class="timeline__marker" aria-hidden="true">
            <UIcon v-if="step.state === 'done'" name="i-lucide-check" />
            <OrderStatusIcon v-else-if="step.state === 'current'" :state="step.key" />
            <template v-else>{{ index + 1 }}</template>
          </span>
          <span class="timeline__label">{{ step.label }}</span>
        </li>
      </ol>

      <aside class="progress-metric" aria-label="Обработано позиций">
        <div class="progress-metric__value">
          {{ order.matchedCount }}<span class="progress-metric__total"> / {{ order.totalCount }}</span>
        </div>
        <p class="progress-metric__label">позиций обработано</p>
        <div class="progress-metric__bar" aria-hidden="true">
          <span :style="{ width: `${processedPercent}%` }" />
        </div>
      </aside>
    </div>

    <div class="next-step">
      <span class="next-step__icon" :data-state="displayState" aria-hidden="true">
        <OrderStatusIcon :state="displayState" />
      </span>
      <div class="next-step__body">
        <p class="eyebrow">Что дальше</p>
        <p class="next-step__text">{{ hero.next }}</p>

        <ul v-if="clarificationItems.length" class="clarification-questions">
          <li v-for="item in clarificationItems" :key="item.position">
            <strong>{{ item.clientName }}</strong>
            <span v-if="item.clarificationQuestion"> — {{ item.clarificationQuestion }}</span>
          </li>
        </ul>

        <UAlert
          v-if="confirmError"
          color="error"
          variant="subtle"
          icon="i-lucide-circle-alert"
          :description="confirmError"
          role="alert"
          class="next-step__error"
        />
      </div>

      <div v-if="clarificationItems.length" class="next-step__action">
        <UTooltip :text="tooltipText" :disabled="confirmationReady">
          <span class="confirm-trigger">
            <UButton
              :color="confirmationReady ? 'primary' : 'neutral'"
              :variant="confirmationReady ? 'solid' : 'soft'"
              size="lg"
              icon="i-lucide-check"
              label="Подтвердить"
              :loading="confirming"
              :disabled="!confirmationReady || confirming"
              @click="emit('confirm')"
            />
          </span>
        </UTooltip>
      </div>
    </div>
  </section>
</template>

<style scoped>
.order-progress {
  --hero-tint: #edf6ff;
  --hero-tint-end: #ffffff;
  --hero-accent: #145fca;
  --hero-chip-border: rgba(29, 122, 252, 0.18);
  position: relative;
  margin-top: 22px;
  padding: 25px 28px 24px;
  overflow: hidden;
  border-color: var(--hero-chip-border);
  background:
    radial-gradient(520px 280px at 102% 0%, var(--hero-tint) 0%, transparent 78%),
    linear-gradient(128deg, var(--hero-tint) 0%, var(--hero-tint-end) 55%, #ffffff 100%);
}

.order-progress[data-tone="success"] {
  --hero-tint: #e9faf3;
  --hero-tint-end: #ffffff;
  --hero-accent: #087d5a;
  --hero-chip-border: rgba(8, 125, 90, 0.16);
}

.order-progress[data-tone="warning"] {
  --hero-tint: #fff6e4;
  --hero-tint-end: #fffdf8;
  --hero-accent: #9b570b;
  --hero-chip-border: rgba(202, 138, 20, 0.2);
}

.order-progress[data-tone="error"] {
  --hero-tint: #fff1ef;
  --hero-tint-end: #fffdfc;
  --hero-accent: #b93832;
  --hero-chip-border: rgba(185, 56, 50, 0.16);
}

.order-progress[data-tone="neutral"] {
  --hero-tint: #f1f4f9;
  --hero-tint-end: #ffffff;
  --hero-accent: #55657b;
  --hero-chip-border: rgba(93, 111, 136, 0.16);
}

.order-progress__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 14px;
}

.order-progress__title {
  margin: 0;
  color: var(--text-strong);
  font-size: 1.35rem;
  font-weight: 650;
  letter-spacing: -0.025em;
  line-height: 1.25;
}

.order-progress__revised {
  color: var(--text-faint);
  font-size: 0.7rem;
  font-weight: 560;
}

.order-progress__body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 186px;
  gap: 28px;
  align-items: center;
  margin-top: 22px;
}

.timeline {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(88px, 1fr));
  gap: 0;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.timeline__step {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  padding-right: 8px;
}

.timeline__step:not(:last-child)::before {
  position: absolute;
  top: 14px;
  left: 28px;
  width: calc(100% - 28px);
  height: 2px;
  background: var(--line-soft);
  content: "";
}

.timeline__step[data-state="done"]:not(:last-child)::before {
  background: #cfe2ff;
}

.timeline__marker {
  position: relative;
  z-index: 1;
  display: grid;
  width: 29px;
  height: 29px;
  place-items: center;
  border: 2px solid var(--line);
  border-radius: 50%;
  color: var(--text-faint);
  background: #fff;
  font-family: var(--font-mono);
  font-size: 0.67rem;
  font-weight: 600;
}

.timeline__marker :deep(svg) {
  width: 15px;
  height: 15px;
  stroke-width: 2.6;
}

.timeline__step[data-state="done"] .timeline__marker {
  border-color: var(--brand);
  color: #fff;
  background: var(--brand);
}

.timeline__step[data-state="current"] .timeline__marker {
  border-color: var(--brand);
  color: var(--brand);
  box-shadow: 0 0 0 5px rgba(29, 122, 252, 0.11);
}

.timeline__step[data-warning="true"][data-state="current"] .timeline__marker {
  border-color: var(--warning);
  color: var(--warning);
  box-shadow: 0 0 0 5px rgba(165, 81, 7, 0.1);
}

.timeline__label {
  display: block;
  margin-top: 9px;
  color: var(--text-muted);
  font-size: 0.8rem;
  font-weight: 550;
  line-height: 1.3;
  text-wrap: balance;
}

.timeline__step[data-state="done"] .timeline__label {
  color: var(--text-base);
}

.timeline__step[data-state="current"] .timeline__label {
  color: var(--brand-strong);
  font-weight: 680;
}

.timeline__step[data-warning="true"][data-state="current"] .timeline__label {
  color: var(--warning);
}

.progress-metric {
  min-width: 0;
  padding: 15px 18px 16px;
  border: 1px solid rgba(255, 255, 255, 0.92);
  border-radius: 19px;
  background: rgba(255, 255, 255, 0.78);
  box-shadow: 0 16px 34px -27px rgba(15, 35, 75, 0.5);
}

.progress-metric__value {
  color: var(--text-strong);
  font-size: 2.22rem;
  font-weight: 650;
  letter-spacing: -0.055em;
  line-height: 1;
  white-space: nowrap;
}

.progress-metric__total {
  color: var(--text-faint);
  font-size: 1.02rem;
  font-weight: 500;
  letter-spacing: -0.02em;
}

.progress-metric__label {
  margin: 8px 0 13px;
  color: var(--text-muted);
  font-size: 0.77rem;
  line-height: 1.35;
}

.progress-metric__bar {
  height: 5px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(23, 43, 77, 0.08);
}

.progress-metric__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--hero-accent);
  transition: width 300ms ease;
}

.next-step {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-top: 22px;
  padding: 13px 15px;
  border: 1px solid color-mix(in srgb, var(--hero-accent) 22%, white);
  border-radius: 15px;
  background: color-mix(in srgb, var(--hero-tint) 54%, white);
}

.next-step__icon {
  display: grid;
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
  place-items: center;
  margin-top: 1px;
  border-radius: 9px;
  color: var(--hero-accent);
  background: #ffffffb8;
}

.next-step__icon :deep(svg) {
  width: 17px;
  height: 17px;
}

.next-step__body {
  min-width: 0;
  flex: 1;
}

.next-step__text {
  margin: 3px 0 0;
  color: var(--text-base);
  font-size: 0.9rem;
  line-height: 1.45;
}

.clarification-questions {
  display: grid;
  gap: 5px;
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
  color: var(--text-muted);
  font-size: 0.8rem;
  line-height: 1.45;
}

.clarification-questions strong {
  color: var(--text-base);
  font-weight: 630;
}

.next-step__action {
  flex: 0 0 auto;
  align-self: center;
}

.confirm-trigger {
  display: inline-flex;
}

.next-step__error {
  margin-top: 10px;
}

.cancelled-note {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 16px;
  border: 1px dashed var(--line);
  border-radius: 14px;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.cancelled-note :deep(svg) {
  width: 18px;
  height: 18px;
}

@media (max-width: 880px) {
  .order-progress__body {
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
  }

  .progress-metric {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: 10px;
    align-items: baseline;
    width: 100%;
    padding: 13px 16px;
    border-radius: 17px;
  }

  .progress-metric__value {
    font-size: 2rem;
  }

  .progress-metric__label {
    margin: 0;
  }

  .progress-metric__bar {
    grid-column: 1 / -1;
    margin-top: 9px;
  }

  .next-step {
    flex-wrap: wrap;
  }

  .next-step__action {
    width: 100%;
    padding-left: 40px;
  }
}

@media (max-width: 700px) {
  .order-progress {
    padding: 21px 19px 20px;
  }

  .timeline {
    grid-template-columns: minmax(0, 1fr);
    margin-top: 3px;
  }

  .timeline__step {
    display: grid;
    grid-template-columns: 29px minmax(0, 1fr);
    column-gap: 11px;
    align-items: start;
    padding-bottom: 17px;
  }

  .timeline__step:last-child {
    padding-bottom: 0;
  }

  .timeline__step:not(:last-child)::before {
    top: 29px;
    left: 13px;
    width: 2px;
    height: calc(100% - 29px);
  }

  .timeline__label {
    margin-top: 3px;
    font-size: 0.87rem;
  }

  .next-step__action {
    padding-left: 0;
  }
}
</style>
