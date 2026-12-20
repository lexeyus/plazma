<script setup lang="ts">
import type { Order } from "~/types/order";
import { formatKopecks } from "~/utils/money";
import {
  PAYMENT_LABELS,
  PAYMENT_TONES,
  getExcludedSummary,
  getPaymentDescription,
} from "~/utils/workflow";

const props = defineProps<{ order: Order; previewTotalKopecks?: number }>();
const emit = defineEmits<{ openEdit: []; openPay: [] }>();

const displayTotal = computed(() => props.previewTotalKopecks ?? props.order.totalKopecks);
const showEstimate = computed(() => !props.order.totalIsFinal && props.order.workflowStatus !== "cancelled");
const showPayment = computed(() => props.order.paymentStatus !== "unpaid");
const excludedSummary = computed(() => getExcludedSummary(props.order));
const excludedCount = computed(
  () => props.order.removedCount + props.order.notOfferedCount + props.order.pendingCount,
);
const estimateText = computed(() => {
  if (props.order.clarificationCount > 0) {
    return "Она изменится после выбора вариантов по уточняемым позициям.";
  }
  if (props.order.pendingCount > 0) return "После подбора оставшихся позиций итог может измениться.";
  return "После повторного подбора итог может измениться.";
});
const invoiceRevision = computed(() => {
  const invoice = props.order.invoice;
  if (!invoice) return "";
  return invoice.revision === 0 ? "Исходный учебный счёт" : `Редакция ${invoice.revision}`;
});
</script>

<template>
  <section id="payment" class="surface-card summary-card" aria-labelledby="summary-title">
    <header class="summary-card__head">
      <h2 id="summary-title" class="summary-title">Сумма заявки</h2>
    </header>

    <div class="summary-amount money">{{ formatKopecks(displayTotal) }}</div>

    <a
      v-if="excludedCount > 0"
      class="excluded-link"
      href="#excluded-items"
      :aria-label="`Перейти к позициям, которые не вошли в счёт: ${excludedSummary}`"
    >
      <UIcon name="i-lucide-circle-alert" aria-hidden="true" />
      <span>{{ excludedSummary }}</span>
      <UIcon name="i-lucide-arrow-down" aria-hidden="true" />
    </a>

    <div v-if="showEstimate" class="estimate-note">
      <UIcon name="i-lucide-circle-alert" aria-hidden="true" />
      <p>
        <strong>Сумма предварительная.</strong>
        {{ estimateText }}
      </p>
    </div>

    <div v-if="showPayment" class="payment-panel">
      <div class="payment-panel__head">
        <span class="payment-panel__label">
          <UIcon name="i-lucide-wallet-cards" aria-hidden="true" />
          Оплата
        </span>
        <UBadge
          :color="PAYMENT_TONES[order.paymentStatus]"
          variant="soft"
          :label="PAYMENT_LABELS[order.paymentStatus]"
        />
      </div>
      <p class="payment-panel__text">{{ getPaymentDescription(order) }}</p>
    </div>

    <div v-if="order.canDemoPay || order.canEdit" class="summary-actions">
      <UButton
        v-if="order.canDemoPay"
        block
        color="primary"
        size="lg"
        icon="i-lucide-credit-card"
        label="Оплатить"
        @click="emit('openPay')"
      />
      <UButton
        v-if="order.canEdit"
        block
        color="neutral"
        variant="outline"
        icon="i-lucide-pencil-line"
        label="Редактировать"
        @click="emit('openEdit')"
      />
    </div>

    <template v-if="order.invoice">
      <a class="download-link" :href="order.invoice.downloadUrl" download>
        <span class="download-link__icon" aria-hidden="true"><UIcon name="i-lucide-file-down" /></span>
        <span class="download-link__copy">
          <span class="download-link__title">Скачать счёт PDF</span>
          <span class="download-link__meta">
            <span class="mono">{{ order.invoice.number }}</span>
            <span aria-hidden="true">·</span>
            <span>{{ invoiceRevision }}</span>
          </span>
        </span>
        <UIcon class="download-link__arrow" name="i-lucide-arrow-down-to-line" aria-hidden="true" />
      </a>
    </template>
    <p v-else class="invoice-pending">Счёт появится после того, как предложение будет готово.</p>
  </section>
</template>

<style scoped>
.summary-card {
  position: sticky;
  top: 92px;
  scroll-margin-top: 92px;
  padding: 24px 24px 21px;
}

.summary-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.summary-title {
  margin: 0;
  color: var(--text-strong);
  font-size: 1.16rem;
  font-weight: 650;
  letter-spacing: -0.018em;
  line-height: 1.35;
}

.summary-amount {
  margin-top: 15px;
  color: var(--text-strong);
  font-size: clamp(2.15rem, 4vw, 2.75rem);
  font-weight: 670;
  letter-spacing: -0.055em;
  line-height: 1.06;
}

.excluded-link {
  display: inline-flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 11px;
  padding: 7px 10px;
  border: 1px solid var(--warning-line);
  border-radius: 10px;
  color: #7d490c;
  background: var(--warning-soft);
  font-size: 0.76rem;
  font-weight: 640;
  line-height: 1.4;
  text-decoration: none;
  transition: border-color 140ms ease, background 140ms ease;
}

.excluded-link:hover {
  border-color: #dba33f;
  background: #fff0d4;
}

.excluded-link :deep(svg) {
  width: 14px;
  height: 14px;
  flex: 0 0 auto;
  margin-top: 2px;
}

.excluded-link :deep(svg:last-child) {
  margin-left: auto;
}

.invoice-pending {
  margin: 16px 0 0;
  padding: 12px 13px;
  border: 1px dashed var(--line);
  border-radius: 13px;
  color: var(--text-faint);
  font-size: 0.75rem;
  line-height: 1.45;
}

.estimate-note {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 15px;
  padding: 11px 12px;
  border: 1px solid var(--warning-line);
  border-radius: 13px;
  color: #785419;
  background: var(--warning-soft);
  font-size: 0.76rem;
  line-height: 1.45;
}

.estimate-note :deep(svg) {
  width: 15px;
  height: 15px;
  flex: 0 0 auto;
  margin-top: 2px;
  color: var(--warning);
}

.estimate-note strong {
  font-weight: 670;
}

.estimate-note p {
  margin: 0;
}

.payment-panel {
  margin-top: 18px;
  padding-top: 17px;
  border-top: 1px solid var(--line-soft);
}

.payment-panel__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.payment-panel__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--text-base);
  font-size: 0.79rem;
  font-weight: 650;
}

.payment-panel__label :deep(svg) {
  width: 16px;
  height: 16px;
  color: var(--text-muted);
}

.payment-panel__text {
  margin: 7px 0 0;
  color: var(--text-muted);
  font-size: 0.77rem;
  line-height: 1.5;
}

.summary-actions {
  display: grid;
  gap: 9px;
  margin-top: 17px;
}

.download-link {
  display: flex;
  align-items: center;
  gap: 11px;
  margin-top: 17px;
  padding: 12px 13px;
  border: 1px solid #cfe2ff;
  border-radius: 15px;
  color: var(--text-base);
  background: var(--brand-softer);
  text-decoration: none;
  transition: border-color 150ms ease, background 150ms ease;
}

.download-link:hover {
  border-color: #a8c9ff;
  background: var(--brand-soft);
}

.download-link__icon {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 10px;
  color: #fff;
  background: var(--brand);
}

.download-link__icon :deep(svg) {
  width: 18px;
  height: 18px;
}

.download-link__copy {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.download-link__title {
  font-size: 0.85rem;
  font-weight: 650;
}

.download-link__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 2px;
  color: var(--text-muted);
  font-size: 0.67rem;
}

.download-link__arrow {
  width: 15px;
  height: 15px;
  flex: 0 0 auto;
  color: var(--brand-strong);
}

@media (max-width: 980px) {
  .summary-card {
    position: static;
  }
}

@media (max-width: 520px) {
  .summary-card {
    padding: 21px 19px 18px;
  }
}
</style>
