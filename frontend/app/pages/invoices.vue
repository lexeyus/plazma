<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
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
  <div class="invoices-page" :data-hydrated="hydrated ? 'true' : 'false'">
    <header class="invoices-heading rise-in">
      <p class="eyebrow">Документы</p>
      <div class="invoices-heading__row">
        <h1>Счета</h1>
        <span v-if="invoices.length" class="invoices-heading__count">
          {{ invoices.length }} {{ pluralizeRu(invoices.length, ["счёт", "счёта", "счетов"]) }}
        </span>
      </div>
      <p class="invoices-heading__lead">
        Актуальные редакции счетов по вашим заявкам. Счёт можно открыть для скачивания в любой момент.
      </p>
    </header>

    <section v-if="error" class="surface-card load-error" role="alert">
      <div class="load-error__icon" aria-hidden="true"><UIcon name="i-lucide-cloud-off" /></div>
      <h2>Не удалось загрузить счета</h2>
      <p>Сервис не ответил. Проверьте соединение и попробуйте ещё раз — данные демо-сессии сохранятся.</p>
      <UButton
        color="primary"
        icon="i-lucide-refresh-cw"
        label="Повторить"
        :loading="pending"
        @click="refresh()"
      />
    </section>

    <section v-else-if="invoices.length" class="surface-card invoice-card" aria-labelledby="invoice-list-title">
      <div class="invoice-card__head">
        <div>
          <p class="eyebrow">Документы по заявкам</p>
          <h2 id="invoice-list-title">Актуальные счета</h2>
        </div>
        <p>Старая редакция уступает место новой после изменения заказа.</p>
      </div>

      <table class="invoice-table">
        <caption class="visually-hidden">Список актуальных счетов по заявкам</caption>
        <thead>
          <tr>
            <th scope="col">Счёт</th>
            <th scope="col">Заявка</th>
            <th scope="col">Дата</th>
            <th scope="col" class="invoice-table__align-right">Сумма</th>
            <th scope="col">Оплата</th>
            <th scope="col"><span class="visually-hidden">Скачать</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in invoices" :key="row.order.number">
            <td data-label="Счёт">
              <span class="invoice-number mono">{{ row.invoice.number }}</span>
              <span class="invoice-revision">{{ row.invoice.revision > 0 ? `Редакция ${row.invoice.revision}` : "Первичный счёт" }}</span>
            </td>
            <td data-label="Заявка">
              <NuxtLink class="invoice-order-link" :to="`/orders/${encodeURIComponent(row.order.number)}`">
                № {{ row.order.number }}
              </NuxtLink>
            </td>
            <td data-label="Дата">
              <time :datetime="row.invoice.createdAt">{{ formatOrderDate(row.invoice.createdAt) }}</time>
            </td>
            <td data-label="Сумма" class="invoice-table__align-right">
              <span class="invoice-amount money">{{ formatKopecks(row.order.totalKopecks) }}</span>
            </td>
            <td data-label="Оплата">
              <UBadge :color="PAYMENT_TONES[row.order.paymentStatus]" variant="soft" :label="PAYMENT_LABELS[row.order.paymentStatus]" />
            </td>
            <td class="invoice-table__action">
              <a
                class="invoice-download"
                :href="row.invoice.downloadUrl"
                download
                :aria-label="`Скачать счёт ${row.invoice.number} по заявке № ${row.order.number}`"
              >
                <UIcon name="i-lucide-file-down" aria-hidden="true" />
                <span>Скачать PDF</span>
              </a>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-else-if="pending" class="loading-block" aria-live="polite">
      <UIcon name="i-lucide-loader-circle" class="loading-block__spinner" aria-hidden="true" />
      <span>Загружаем счета…</span>
    </section>

    <section v-else class="surface-card empty-state">
      <span class="empty-state__icon" aria-hidden="true"><UIcon name="i-lucide-receipt-text" /></span>
      <h2>Счетов пока нет</h2>
      <p>Счета появятся здесь, когда будут сформированы предложения по вашим заявкам.</p>
    </section>
  </div>
</template>

<style scoped>
.invoices-page {
  min-width: 0;
}

.invoices-heading {
  padding-top: 24px;
}

.invoices-heading__row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 16px;
  margin-top: 5px;
}

.invoices-heading h1 {
  margin: 0;
  color: var(--text-strong);
  font-size: clamp(2.15rem, 4.8vw, 3.35rem);
  font-weight: 680;
  letter-spacing: -0.05em;
  line-height: 1.05;
}

.invoices-heading__count {
  color: var(--text-faint);
  font-size: 0.78rem;
  font-weight: 560;
  white-space: nowrap;
}

.invoices-heading__lead {
  max-width: 62ch;
  margin: 10px 0 0;
  color: var(--text-muted);
  font-size: 0.97rem;
  line-height: 1.55;
}

.invoice-card {
  margin-top: 24px;
  padding: 22px 23px 8px;
}

.invoice-card__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px 24px;
  margin-bottom: 14px;
}

.invoice-card__head h2 {
  margin: 4px 0 0;
  color: var(--text-strong);
  font-size: 1.28rem;
  font-weight: 650;
  letter-spacing: -0.025em;
}

.invoice-card__head p:not(.eyebrow) {
  max-width: 330px;
  margin: 0 0 2px;
  color: var(--text-faint);
  font-size: 0.72rem;
  line-height: 1.45;
  text-align: right;
}

.invoice-table {
  width: 100%;
  border-collapse: collapse;
  color: var(--text-base);
  font-size: 0.78rem;
}

.invoice-table th {
  padding: 11px 10px;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  color: var(--text-faint);
  font-size: 0.65rem;
  font-weight: 680;
  letter-spacing: 0.075em;
  text-align: left;
  text-transform: uppercase;
  white-space: nowrap;
}

.invoice-table td {
  padding: 14px 10px;
  border-bottom: 1px solid var(--line-soft);
  vertical-align: middle;
}

.invoice-table tbody tr:last-child td {
  border-bottom: 0;
}

.invoice-table__align-right {
  text-align: right !important;
}

.invoice-number {
  display: block;
  color: var(--text-strong);
  font-size: 0.74rem;
  font-weight: 600;
  white-space: nowrap;
}

.invoice-revision {
  display: block;
  margin-top: 4px;
  color: var(--text-faint);
  font-size: 0.68rem;
}

.invoice-order-link {
  color: var(--brand-strong);
  font-weight: 630;
  text-decoration: none;
  white-space: nowrap;
}

.invoice-order-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.invoice-amount {
  color: var(--text-strong);
  font-size: 0.85rem;
  font-weight: 660;
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.invoice-table time {
  color: var(--text-muted);
  white-space: nowrap;
}

.invoice-table__action {
  width: 1%;
  text-align: right;
}

.invoice-download {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 34px;
  padding: 7px 11px;
  border: 1px solid #cfe2ff;
  border-radius: 10px;
  color: var(--brand-strong);
  background: var(--brand-softer);
  font-size: 0.72rem;
  font-weight: 640;
  text-decoration: none;
  white-space: nowrap;
  transition: background 140ms ease, border-color 140ms ease;
}

.invoice-download:hover {
  border-color: #a8c9ff;
  background: var(--brand-soft);
}

.invoice-download :deep(svg) {
  width: 15px;
  height: 15px;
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

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 9px;
  margin-top: 24px;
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
  margin: 0;
  color: var(--text-muted);
  font-size: 0.88rem;
  line-height: 1.55;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 820px) {
  .invoice-card {
    padding: 19px 16px 14px;
    border: 0;
    background: transparent;
    box-shadow: none;
  }

  .invoice-card__head {
    display: block;
    padding: 0 2px;
  }

  .invoice-card__head p:not(.eyebrow) {
    margin-top: 8px;
    text-align: left;
  }

  .invoice-table,
  .invoice-table tbody,
  .invoice-table tr,
  .invoice-table td {
    display: block;
    width: 100%;
  }

  .invoice-table thead {
    display: none;
  }

  .invoice-table tbody {
    display: grid;
    gap: 11px;
    margin-top: 13px;
  }

  .invoice-table tr {
    padding: 15px 15px 12px;
    border: 1px solid var(--line);
    border-radius: 17px;
    background: var(--surface);
    box-shadow: var(--shadow-card);
  }

  .invoice-table td,
  .invoice-table tbody tr:last-child td {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 15px;
    padding: 5px 0;
    border: 0;
    text-align: right;
  }

  .invoice-table td::before {
    flex: 0 0 auto;
    color: var(--text-faint);
    font-size: 0.66rem;
    font-weight: 600;
    text-align: left;
  }

  .invoice-table td[data-label="Счёт"]::before { content: "Счёт"; }
  .invoice-table td[data-label="Заявка"]::before { content: "Заявка"; }
  .invoice-table td[data-label="Дата"]::before { content: "Дата"; }
  .invoice-table td[data-label="Сумма"]::before { content: "Сумма"; }
  .invoice-table td[data-label="Оплата"]::before { content: "Оплата"; }

  .invoice-table td:first-child {
    display: block;
    padding-top: 0;
    padding-bottom: 11px;
    border-bottom: 1px solid var(--line-soft);
    text-align: left;
  }

  .invoice-table td:first-child::before {
    display: none;
  }

  .invoice-number {
    font-size: 0.9rem;
  }

  .invoice-revision {
    display: inline;
    margin-left: 8px;
  }

  .invoice-table__action {
    display: block !important;
    width: 100% !important;
    padding-top: 11px !important;
    border-top: 1px solid var(--line-soft) !important;
    text-align: left !important;
  }

  .invoice-download {
    width: 100%;
    min-height: 40px;
  }
}

@media (max-width: 640px) {
  .invoices-heading {
    padding-top: 18px;
  }

  .invoices-heading__lead {
    margin-top: 8px;
    font-size: 0.9rem;
  }
}
</style>
