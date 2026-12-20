<script setup lang="ts">
import type { Order } from "~/types/order";
import { getHeroContent, getTimeline } from "~/utils/workflow";

const props = defineProps<{ order: Order }>();
const timeline = computed(() => getTimeline(props.order));
const hero = computed(() => getHeroContent(props.order));
</script>

<template>
  <section class="surface-card process-card" aria-labelledby="process-title">
    <header class="process-card__head">
      <div>
        <p class="eyebrow">Как проходит заявка</p>
        <h2 id="process-title" class="section-title">Ход обработки</h2>
      </div>
      <p class="process-card__note">Оплата учитывается отдельно и не меняет этап обработки.</p>
    </header>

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
          <span v-else-if="step.state === 'current'" class="timeline__dot" />
          <template v-else>{{ index + 1 }}</template>
        </span>
        <span class="timeline__label">{{ step.label }}</span>
        <span v-if="step.state === 'current'" class="timeline__now">Сейчас</span>
      </li>
    </ol>

    <div class="next-step">
      <span class="next-step__icon" aria-hidden="true"><UIcon name="i-lucide-corner-down-right" /></span>
      <div>
        <p class="eyebrow">Что дальше</p>
        <p class="next-step__text">{{ hero.next }}</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.process-card {
  padding: 25px 26px 24px;
}

.process-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
}

.process-card__note {
  max-width: 260px;
  margin: 3px 0 0;
  color: var(--text-faint);
  font-size: 0.76rem;
  line-height: 1.45;
  text-align: right;
}

.section-title {
  margin: 4px 0 0;
  color: var(--text-strong);
  font-size: 1.35rem;
  font-weight: 650;
  letter-spacing: -0.025em;
  line-height: 1.25;
}

.timeline {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
  gap: 0;
  margin: 24px 0 0;
  padding: 0;
  list-style: none;
}

.timeline__step {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  padding-right: 10px;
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

.timeline__dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: currentColor;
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

.timeline__now {
  margin-top: 4px;
  padding: 1px 7px;
  border-radius: 999px;
  color: var(--brand-strong);
  background: var(--brand-soft);
  font-size: 0.64rem;
  font-weight: 650;
  line-height: 1.55;
}

.timeline__step[data-warning="true"] .timeline__now {
  color: var(--warning);
  background: var(--warning-soft);
}

.next-step {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-top: 23px;
  padding: 13px 15px;
  border: 1px solid #dbeaff;
  border-radius: 15px;
  background: var(--brand-softer);
}

.next-step__icon {
  display: grid;
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
  place-items: center;
  margin-top: 1px;
  border-radius: 9px;
  color: var(--brand-strong);
  background: #e2efff;
}

.next-step__icon :deep(svg) {
  width: 16px;
  height: 16px;
}

.next-step__text {
  margin: 3px 0 0;
  color: var(--text-base);
  font-size: 0.9rem;
  line-height: 1.45;
}

.cancelled-note {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-top: 20px;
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

@media (max-width: 700px) {
  .process-card {
    padding: 22px 20px 20px;
  }

  .process-card__head {
    display: block;
  }

  .process-card__note {
    margin-top: 8px;
    text-align: left;
  }

  .timeline {
    grid-template-columns: minmax(0, 1fr);
    margin-top: 20px;
  }

  .timeline__step {
    display: grid;
    grid-template-columns: 29px minmax(0, 1fr) auto;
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

  .timeline__now {
    margin-top: 2px;
  }
}
</style>
