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
const emit = defineEmits<{ openEdit: []; openPay: []; openCancel: [] }>();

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
  <UCard
    id="payment"
    aria-labelledby="summary-title"
    class="sticky top-24 scroll-mt-24 max-lg:static"
    :ui="{ body: 'p-6 max-sm:p-5' }"
    data-testid="summary-card"
  >
    <header>
      <h2 id="summary-title" class="m-0 text-lg font-semibold tracking-tight text-highlighted">Сумма заявки</h2>
    </header>

    <div class="mt-3 text-4xl leading-none font-bold tracking-tight whitespace-nowrap text-highlighted tabular-nums" data-testid="summary-amount">
      {{ formatKopecks(displayTotal) }}
    </div>

    <UButton
      v-if="excludedCount > 0"
      to="#excluded-items"
      color="warning"
      variant="subtle"
      size="sm"
      icon="i-lucide-circle-alert"
      trailing-icon="i-lucide-arrow-down"
      :label="excludedSummary"
      :aria-label="`Перейти к позициям, которые не вошли в счёт: ${excludedSummary}`"
      class="mt-3 h-auto justify-start py-2 text-left whitespace-normal"
      :ui="{ label: 'whitespace-normal text-left' }"
      data-testid="excluded-link"
    />

    <UAlert
      v-if="showEstimate"
      color="warning"
      icon="i-lucide-circle-alert"
      class="mt-4"
      data-testid="estimate-note"
    >
      <template #description>
        <p class="m-0 text-xs leading-relaxed">
          <strong class="font-semibold">Сумма предварительная.</strong>
          {{ estimateText }}
        </p>
      </template>
    </UAlert>

    <div v-if="showPayment" class="mt-4 border-t border-default pt-4" data-testid="payment-panel">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="inline-flex items-center gap-1.5 text-sm font-semibold text-default">
          <UIcon name="i-lucide-wallet-cards" class="size-4 text-muted" aria-hidden="true" />
          Оплата
        </span>
        <UBadge
          :color="PAYMENT_TONES[order.paymentStatus]"
          variant="soft"
          :label="PAYMENT_LABELS[order.paymentStatus]"
        />
      </div>
      <p class="mt-2 mb-0 text-xs leading-relaxed text-muted">{{ getPaymentDescription(order) }}</p>
    </div>

    <div v-if="order.canDemoPay || order.canEdit || order.canCancel" class="mt-4 grid gap-2.5">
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
      <UButton
        v-if="order.canCancel"
        block
        color="error"
        variant="outline"
        icon="i-lucide-circle-x"
        label="Отменить заказ"
        data-testid="cancel-order-button"
        @click="emit('openCancel')"
      />
    </div>

    <template v-if="order.invoice">
      <UButton
        :href="order.invoice.downloadUrl"
        download
        block
        color="primary"
        variant="soft"
        size="lg"
        class="mt-4 h-auto justify-start gap-3 p-3.5 text-left"
        :aria-label="`Скачать счёт ${order.invoice.number} по заявке № ${order.number}`"
        data-testid="download-link"
        data-download="invoice"
      >
        <span class="grid size-9 flex-none place-items-center rounded-xl bg-primary text-inverted" aria-hidden="true">
          <UIcon name="i-lucide-file-down" class="size-4.5" />
        </span>
        <span class="flex min-w-0 flex-1 flex-col">
          <span class="text-sm font-semibold">Скачать счёт PDF</span>
          <span class="mt-0.5 flex flex-wrap gap-x-1 text-xs font-normal text-muted">
            <span class="font-mono tabular-nums">{{ order.invoice.number }}</span>
            <span aria-hidden="true">·</span>
            <span>{{ invoiceRevision }}</span>
          </span>
        </span>
        <UIcon name="i-lucide-arrow-down-to-line" class="size-4 flex-none text-primary" aria-hidden="true" />
      </UButton>
    </template>
    <p v-else class="mt-4 mb-0 rounded-xl border border-dashed border-default p-3 text-xs leading-relaxed text-dimmed" data-testid="invoice-pending">
      {{ order.workflowStatus === "cancelled" ? "Заказ отменён — счёт не формировался." : "Счёт появится после того, как предложение будет готово." }}
    </p>
  </UCard>
</template>