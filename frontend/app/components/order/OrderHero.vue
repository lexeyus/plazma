<script setup lang="ts">
import type { Order } from "~/types/order";
import { formatKopecks, pluralizeRu } from "~/utils/money";
import { getHeroContent } from "~/utils/workflow";

const props = defineProps<{ order: Order }>();
const emit = defineEmits<{ openEdit: []; openPay: [] }>();

const hero = computed(() => getHeroContent(props.order));
const metric = computed(() => {
  const order = props.order;
  if (order.workflowStatus === "cancelled") return null;
  if (order.pendingCount > 0) {
    return {
      kicker: "Подбор",
      value: String(order.matchedCount),
      suffix: ` / ${order.totalCount}`,
      label: "позиций оценено",
    };
  }
  if (order.workflowStatus === "offer_ready") {
    return {
      kicker: "Предложение",
      value: String(order.matchedCount),
      suffix: "",
      label: `${pluralizeRu(order.matchedCount, ["позиция", "позиции", "позиций"])} в предложении`,
    };
  }
  return {
    kicker: "Заказ",
    value: String(order.matchedCount),
    suffix: "",
    label: `${pluralizeRu(order.matchedCount, ["позиция", "позиции", "позиций"])} в заказе`,
  };
});

const calmHint = computed(() => {
  if (props.order.workflowStatus === "clarification") {
    return "Без вашего ответа подбор приостановлен.";
  }
  if (props.order.workflowStatus === "cancelled") return "Обработка заявки остановлена.";
  if (props.order.workflowStatus === "completed") return "Заявка закрыта — документы остаются доступными.";
  return "От вас сейчас ничего не требуется.";
});
</script>

<template>
  <section class="order-hero surface-card rise-in" :data-tone="hero.tone" aria-labelledby="status-title">
    <div class="order-hero__copy">
      <div class="order-hero__topline">
        <span class="status-chip">
          <span class="status-chip__dot" aria-hidden="true" />
          {{ hero.tag }}
        </span>
        <span v-if="order.demoScenario" class="meta-chip">Демо-состояние</span>
        <span v-if="order.offerRevision > 0" class="meta-chip meta-chip--revised">
          Изменено вами · редакция {{ order.offerRevision }}
        </span>
      </div>

      <h2 id="status-title" class="order-hero__title">{{ hero.title }}</h2>
      <p class="order-hero__lead">{{ hero.description }}</p>

      <div v-if="order.canDemoPay" class="order-hero__actions">
        <UButton
          color="primary"
          size="lg"
          icon="i-lucide-credit-card"
          label="Оплатить счёт (демо)"
          @click="emit('openPay')"
        />
        <UButton
          color="neutral"
          variant="outline"
          size="lg"
          icon="i-lucide-pencil-line"
          label="Изменить заказ"
          @click="emit('openEdit')"
        />
      </div>
      <p v-else class="order-hero__hint">
        <UIcon
          :name="hero.actionRequired ? 'i-lucide-circle-alert' : 'i-lucide-circle-check-big'"
          aria-hidden="true"
        />
        <span>{{ calmHint }}</span>
      </p>

      <a class="hero-invoice-link" :href="order.invoice.downloadUrl" download>
        <UIcon name="i-lucide-file-down" aria-hidden="true" />
        Скачать счёт PDF
        <span class="hero-invoice-link__amount money">{{ formatKopecks(order.totalKopecks) }}</span>
      </a>
    </div>

    <div v-if="metric" class="hero-metric" :aria-label="`${metric.kicker}: ${metric.value}${metric.suffix} ${metric.label}`">
      <span class="hero-metric__kicker">{{ metric.kicker }}</span>
      <div class="hero-metric__value">
        {{ metric.value }}<span class="hero-metric__suffix">{{ metric.suffix }}</span>
      </div>
      <p class="hero-metric__label">{{ metric.label }}</p>
      <div class="hero-metric__bar" aria-hidden="true">
        <span :style="{ width: `${order.totalCount ? Math.round((order.matchedCount / order.totalCount) * 100) : 0}%` }" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.order-hero {
  --hero-tint: #edf6ff;
  --hero-tint-end: #ffffff;
  --hero-accent: #145fca;
  --hero-chip-bg: rgba(255, 255, 255, 0.78);
  --hero-chip-border: rgba(29, 122, 252, 0.18);
  --hero-chip-text: #175fb8;
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 28px;
  margin-top: 22px;
  padding: 34px 36px;
  overflow: hidden;
  background:
    radial-gradient(520px 280px at 102% 0%, var(--hero-tint) 0%, transparent 78%),
    linear-gradient(128deg, var(--hero-tint) 0%, var(--hero-tint-end) 55%, #ffffff 100%);
  border-color: var(--hero-chip-border);
}

.order-hero[data-tone="success"] {
  --hero-tint: #e9faf3;
  --hero-tint-end: #ffffff;
  --hero-accent: #087d5a;
  --hero-chip-border: rgba(8, 125, 90, 0.16);
  --hero-chip-text: #087d5a;
}

.order-hero[data-tone="warning"] {
  --hero-tint: #fff6e4;
  --hero-tint-end: #fffdf8;
  --hero-accent: #9b570b;
  --hero-chip-border: rgba(202, 138, 20, 0.2);
  --hero-chip-text: #8c4d05;
}

.order-hero[data-tone="error"] {
  --hero-tint: #fff1ef;
  --hero-tint-end: #fffdfc;
  --hero-accent: #b93832;
  --hero-chip-border: rgba(185, 56, 50, 0.16);
  --hero-chip-text: #a32c26;
}

.order-hero[data-tone="neutral"] {
  --hero-tint: #f1f4f9;
  --hero-tint-end: #ffffff;
  --hero-accent: #55657b;
  --hero-chip-border: rgba(93, 111, 136, 0.16);
  --hero-chip-text: #4b5b71;
}

.order-hero__copy {
  position: relative;
  z-index: 1;
  min-width: 0;
}

.order-hero__topline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.status-chip,
.meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 28px;
  padding: 4px 11px;
  border: 1px solid var(--hero-chip-border);
  border-radius: 999px;
  color: var(--hero-chip-text);
  background: var(--hero-chip-bg);
  font-size: 0.75rem;
  font-weight: 650;
  line-height: 1.25;
}

.status-chip__dot {
  width: 7px;
  height: 7px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--hero-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--hero-accent) 14%, transparent);
}

.meta-chip--revised {
  color: var(--text-muted);
  border-color: var(--line);
}

.order-hero__title {
  max-width: 720px;
  margin: 13px 0 9px;
  color: var(--text-strong);
  font-size: clamp(2.1rem, 4.2vw, 3.25rem);
  font-weight: 680;
  letter-spacing: -0.045em;
  line-height: 1.05;
}

.order-hero__lead {
  max-width: 62ch;
  margin: 0;
  color: var(--text-muted);
  font-size: clamp(1rem, 1.45vw, 1.08rem);
  line-height: 1.55;
}

.order-hero__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 22px;
}

.order-hero__hint {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 20px 0 0;
  color: var(--text-muted);
  font-size: 0.9rem;
  font-weight: 520;
}

.order-hero__hint :deep(svg) {
  width: 18px;
  height: 18px;
  margin-top: 2px;
  color: var(--hero-accent);
}

.hero-invoice-link {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  width: fit-content;
  max-width: 100%;
  margin-top: 18px;
  color: var(--hero-accent);
  font-size: 0.86rem;
  font-weight: 630;
  text-decoration: none;
}

.hero-invoice-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.hero-invoice-link :deep(svg) {
  width: 17px;
  height: 17px;
}

.hero-invoice-link__amount {
  margin-left: 4px;
  padding-left: 10px;
  border-left: 1px solid color-mix(in srgb, var(--hero-accent) 25%, transparent);
  font-weight: 680;
}

.hero-metric {
  position: relative;
  z-index: 1;
  width: 190px;
  padding: 17px 19px 18px;
  border: 1px solid rgba(255, 255, 255, 0.92);
  border-radius: 21px;
  background: rgba(255, 255, 255, 0.76);
  box-shadow: 0 16px 34px -27px rgba(15, 35, 75, 0.5);
}

.hero-metric__kicker {
  display: block;
  color: var(--hero-accent);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.085em;
  text-transform: uppercase;
}

.hero-metric__value {
  margin-top: 5px;
  color: var(--text-strong);
  font-size: 2.55rem;
  font-weight: 650;
  letter-spacing: -0.055em;
  line-height: 1;
}

.hero-metric__suffix {
  color: var(--text-faint);
  font-size: 1.05rem;
  font-weight: 500;
  letter-spacing: -0.02em;
}

.hero-metric__label {
  margin: 8px 0 13px;
  color: var(--text-muted);
  font-size: 0.78rem;
  line-height: 1.35;
}

.hero-metric__bar {
  height: 5px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(23, 43, 77, 0.08);
}

.hero-metric__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--hero-accent);
  transition: width 300ms ease;
}

@media (max-width: 800px) {
  .order-hero {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
    margin-top: 18px;
    padding: 25px 22px 23px;
  }

  .hero-metric {
    display: grid;
    grid-template-columns: auto 1fr;
    column-gap: 10px;
    align-items: baseline;
    width: 100%;
    padding: 13px 16px;
    border-radius: 17px;
  }

  .hero-metric__kicker {
    grid-column: 1 / -1;
  }

  .hero-metric__value {
    margin-top: 2px;
    font-size: 2rem;
  }

  .hero-metric__label {
    margin: 0;
  }

  .hero-metric__bar {
    grid-column: 1 / -1;
    margin-top: 9px;
  }
}

@media (max-width: 520px) {
  .order-hero__actions {
    align-items: stretch;
  }

  .order-hero__actions > * {
    width: 100%;
  }

  .hero-invoice-link__amount {
    display: none;
  }
}
</style>
