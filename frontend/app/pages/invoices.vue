<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import type { TableColumn } from "@nuxt/ui";
import type { OrderSummary } from "~/types/order";
import { formatOrderDate } from "~/utils/date";
import { formatKopecks, pluralizeRu } from "~/utils/money";
import { PAYMENT_LABELS, PAYMENT_TONES } from "~/utils/workflow";

const { orders, error, pending, refresh } = await useOrders();

const hydrated = ref(false);
onMounted(() => {
  hydrated.value = true;
});

interface InvoiceRow {
  order: OrderSummary;
  invoice: NonNullable<OrderSummary["invoice"]>;
}

const invoices = computed<InvoiceRow[]>(() =>
  orders.value
    .flatMap((order) => (order.invoice ? [{ order, invoice: order.invoice }] : []))
    .sort((left, right) => new Date(right.invoice.createdAt).getTime() - new Date(left.invoice.createdAt).getTime()),
);

const columns: TableColumn<InvoiceRow>[] = [
  { id: "invoice", header: "Счёт" },
  { id: "order", header: "Заявка" },
  { id: "date", header: "Дата" },
  {
    id: "amount",
    header: "Сумма",
    meta: { class: { th: "text-right", td: "text-right" } },
  },
  { id: "payment", header: "Оплата" },
  { id: "download", header: "Скачать" },
];

useHead({
  title: "Счета — Кабинет покупателя",
  meta: [
    {
      name: "description",
      content: "Актуальные учебные счета по заявкам покупателя.",
    },
  ],
});
</script>

<template>
  <div class="min-w-0" data-testid="invoices-page" :data-hydrated="hydrated ? 'true' : 'false'">
    <header class="pt-6 max-sm:pt-4">
      <div class="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <h1 class="m-0 text-4xl font-bold tracking-tight text-highlighted sm:text-5xl">Счета</h1>
        <span v-if="invoices.length" class="text-xs font-medium whitespace-nowrap text-dimmed">
          {{ invoices.length }} {{ pluralizeRu(invoices.length, ["счёт", "счёта", "счетов"]) }}
        </span>
      </div>
    </header>

    <AppStatePanel
      v-if="error"
      role="alert"
      icon="i-lucide-cloud-off"
      title="Не удалось загрузить счета"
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

    <template v-else-if="invoices.length">
      <UCard class="mt-6 hidden md:block" :ui="{ body: 'p-0 sm:p-0' }" aria-label="Счета по заявкам">
        <UTable
          :data="invoices"
          :columns="columns"
          caption="Список актуальных счетов по заявкам"
        >
          <template #invoice-cell="{ row }">
            <div class="flex flex-col">
              <span class="font-mono text-xs font-semibold whitespace-nowrap text-highlighted">{{ row.original.invoice.number }}</span>
              <span class="mt-1 text-xs text-dimmed">
                {{ row.original.invoice.revision > 0 ? `Редакция ${row.original.invoice.revision}` : "Первичный счёт" }}
              </span>
            </div>
          </template>
          <template #order-cell="{ row }">
            <NuxtLink
              class="font-semibold whitespace-nowrap text-primary hover:underline hover:underline-offset-4"
              :to="`/orders/${encodeURIComponent(row.original.order.number)}`"
            >
              № {{ row.original.order.number }}
            </NuxtLink>
          </template>
          <template #date-cell="{ row }">
            <time class="text-muted whitespace-nowrap" :datetime="row.original.invoice.createdAt">
              {{ formatOrderDate(row.original.invoice.createdAt) }}
            </time>
          </template>
          <template #amount-cell="{ row }">
            <span class="font-semibold whitespace-nowrap text-highlighted">{{ formatKopecks(row.original.order.totalKopecks) }}</span>
          </template>
          <template #payment-cell="{ row }">
            <UBadge :color="PAYMENT_TONES[row.original.order.paymentStatus]" variant="soft" :label="PAYMENT_LABELS[row.original.order.paymentStatus]" />
          </template>
          <template #download-cell="{ row }">
            <UButton
              :href="row.original.invoice.downloadUrl"
              download
              color="primary"
              variant="soft"
              size="sm"
              icon="i-lucide-file-down"
              label="Скачать PDF"
              :aria-label="`Скачать счёт ${row.original.invoice.number} по заявке № ${row.original.order.number}`"
            />
          </template>
        </UTable>
      </UCard>

      <ul class="mt-4 grid gap-3 md:hidden" aria-label="Счета по заявкам">
        <li v-for="row in invoices" :key="row.order.number">
          <UCard :ui="{ body: 'p-4' }">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="m-0 font-mono text-sm font-semibold text-highlighted">{{ row.invoice.number }}</p>
                <p class="mt-1 mb-0 text-xs text-dimmed">
                  {{ row.invoice.revision > 0 ? `Редакция ${row.invoice.revision}` : "Первичный счёт" }}
                </p>
              </div>
              <UBadge :color="PAYMENT_TONES[row.order.paymentStatus]" variant="soft" :label="PAYMENT_LABELS[row.order.paymentStatus]" />
            </div>
            <dl class="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
              <dt class="text-dimmed">Заявка</dt>
              <dd class="m-0 text-right">
                <NuxtLink
                  class="font-semibold text-primary hover:underline hover:underline-offset-4"
                  :to="`/orders/${encodeURIComponent(row.order.number)}`"
                >
                  № {{ row.order.number }}
                </NuxtLink>
              </dd>
              <dt class="text-dimmed">Дата</dt>
              <dd class="m-0 text-right text-muted">
                <time :datetime="row.invoice.createdAt">{{ formatOrderDate(row.invoice.createdAt) }}</time>
              </dd>
              <dt class="text-dimmed">Сумма</dt>
              <dd class="m-0 text-right font-semibold text-highlighted">{{ formatKopecks(row.order.totalKopecks) }}</dd>
            </dl>
            <UButton
              :href="row.invoice.downloadUrl"
              download
              block
              color="primary"
              variant="soft"
              icon="i-lucide-file-down"
              label="Скачать PDF"
              class="mt-3"
              :aria-label="`Скачать счёт ${row.invoice.number} по заявке № ${row.order.number}`"
            />
          </UCard>
        </li>
      </ul>
    </template>

    <AppStatePanel
      v-else-if="pending"
      loading
      icon="i-lucide-loader-circle"
      title="Загружаем счета…"
      aria-live="polite"
    />

    <AppStatePanel
      v-else
      icon="i-lucide-receipt-text"
      title="Счетов пока нет"
      description="Счета появятся здесь, когда будут сформированы предложения по вашим заявкам."
    />
  </div>
</template>
