<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import type { ClarificationChoiceValue, ClarificationDraft } from "~/types/order";
import { getPreviewTotalKopecks, toClarificationPayload } from "~/utils/clarification";
import { apiErrorMessage } from "~/utils/workflow";

const route = useRoute();
const orderNumber = computed(() => String(route.params.number ?? ""));
const { order, error, pending, refresh, saveOrderChanges, demoPay, confirmClarification } =
  await useOrder(orderNumber);

const editorOpen = ref(false);
const payOpen = ref(false);
const hydrated = ref(false);
const clarificationDraft = reactive<ClarificationDraft>({});
const confirmingClarification = ref(false);
const clarificationError = ref("");
const toast = useToast();

const previewTotalKopecks = computed(() =>
  order.value ? getPreviewTotalKopecks(order.value, clarificationDraft) : 0,
);

function clearClarificationDraft(): void {
  for (const key of Object.keys(clarificationDraft)) Reflect.deleteProperty(clarificationDraft, key);
  clarificationError.value = "";
}

function selectClarification(position: number, choice: ClarificationChoiceValue): void {
  clarificationDraft[position] = choice;
  clarificationError.value = "";
}

async function handleConfirmClarification(): Promise<void> {
  if (!order.value || confirmingClarification.value) return;
  confirmingClarification.value = true;
  clarificationError.value = "";
  try {
    await confirmClarification(toClarificationPayload(order.value, clarificationDraft));
    clearClarificationDraft();
    toast.add({
      title: "Варианты подтверждены",
      description: "Предложение готово — счёт сформирован.",
      color: "success",
    });
  } catch (error) {
    clarificationError.value = apiErrorMessage(
      error,
      "Не удалось подтвердить выбор. Попробуйте ещё раз.",
    );
  } finally {
    confirmingClarification.value = false;
  }
}

watch(
  () => [order.value?.number, order.value?.workflowStatus, order.value?.offerRevision],
  () => clearClarificationDraft(),
);
onMounted(() => {
  hydrated.value = true;
});

const errorStatus = computed(() => {
  const candidate = error.value as { statusCode?: number; status?: number } | null;
  return candidate?.statusCode ?? candidate?.status;
});
const isNotFound = computed(() => errorStatus.value === 404);

useHead({
  title: computed(() =>
    order.value
      ? `Заявка № ${order.value.number} — Кабинет покупателя`
      : isNotFound.value
        ? "Заявка не найдена — Кабинет покупателя"
        : "Заявка — Кабинет покупателя",
  ),
});
</script>

<template>
  <div class="order-page" :data-hydrated="hydrated ? 'true' : 'false'">
    <NuxtLink class="back-link" to="/">
      <UIcon name="i-lucide-arrow-left" aria-hidden="true" />
      Все заказы
    </NuxtLink>

    <section v-if="error" class="surface-card load-error" role="alert">
      <div class="load-error__icon" aria-hidden="true"><UIcon name="i-lucide-cloud-off" /></div>
      <p class="eyebrow">Заявка № {{ orderNumber }}</p>
      <h1>{{ isNotFound ? "Заявка не найдена" : "Не удалось загрузить заявку" }}</h1>
      <p v-if="isNotFound">
        Возможно, номер указан неверно или заявка недоступна в этой демо-сессии.
      </p>
      <p v-else>
        Сервис не ответил. Проверьте соединение и попробуйте ещё раз — данные демо-сессии сохранятся.
      </p>
      <UButton
        v-if="isNotFound"
        to="/"
        color="primary"
        icon="i-lucide-arrow-left"
        label="К заказам"
      />
      <UButton
        v-else
        color="primary"
        icon="i-lucide-refresh-cw"
        label="Повторить"
        :loading="pending"
        @click="refresh()"
      />
    </section>

    <template v-else-if="order">
      <header class="page-heading rise-in">
        <div class="page-heading__row">
          <h1>Заявка <span class="page-heading__number">№ {{ order.number }}</span></h1>
          <dl class="requisites" aria-label="Реквизиты плательщика">
            <div class="requisites__name">
              <dt class="visually-hidden">Плательщик</dt>
              <dd>{{ order.payer.name }}</dd>
            </div>
            <div>
              <dt>ИНН</dt>
              <dd class="mono">{{ order.payer.inn }}</dd>
            </div>
            <div>
              <dt>КПП</dt>
              <dd class="mono">{{ order.payer.kpp }}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd><a :href="`mailto:${order.payer.email}`">{{ order.payer.email }}</a></dd>
            </div>
            <div class="requisites__address">
              <dt>Адрес</dt>
              <dd>{{ order.payer.address }}</dd>
            </div>
          </dl>
        </div>
      </header>

      <OrderProgress
        :order="order"
        :draft="clarificationDraft"
        :confirming="confirmingClarification"
        :confirm-error="clarificationError"
        @confirm="handleConfirmClarification"
      />

      <div class="order-layout">
        <div class="order-layout__main">
          <OrderItems
            :order="order"
            :draft="clarificationDraft"
            @select="selectClarification"
          />
        </div>
        <aside class="order-layout__aside" aria-label="Сумма заказа и оплата">
          <OrderSummary
            :order="order"
            :preview-total-kopecks="previewTotalKopecks"
            @open-edit="editorOpen = true"
            @open-pay="payOpen = true"
          />
        </aside>
      </div>
    </template>

    <div v-else class="loading-block" aria-live="polite">
      <UIcon name="i-lucide-loader-circle" class="loading-block__spinner" aria-hidden="true" />
      <span>Загружаем заявку…</span>
    </div>

    <OrderEditDrawer
      v-if="order"
      v-model:open="editorOpen"
      :order="order"
      :save="saveOrderChanges"
    />
    <DemoPayModal v-if="order" v-model:open="payOpen" :order="order" :pay="demoPay" />
  </div>
</template>

<style scoped>
.order-page {
  min-width: 0;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-top: 22px;
  padding: 3px 0;
  color: var(--text-muted);
  font-size: 0.8rem;
  font-weight: 600;
  text-decoration: none;
}

.back-link:hover {
  color: var(--brand-strong);
}

.back-link :deep(svg) {
  width: 15px;
  height: 15px;
}

.page-heading {
  padding-top: 14px;
}

.page-heading__row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 24px;
  margin-top: 5px;
}

.page-heading h1 {
  margin: 0;
  color: var(--text-strong);
  font-size: clamp(2rem, 4.4vw, 3.05rem);
  font-weight: 680;
  letter-spacing: -0.047em;
  line-height: 1.08;
}

.page-heading__number {
  color: var(--text-muted);
  font-weight: 540;
}

.requisites {
  display: grid;
  grid-template-columns: repeat(3, max-content);
  gap: 5px 16px;
  justify-content: end;
  max-width: 660px;
  margin: 8px 0 0;
}

.requisites > div {
  display: flex;
  min-width: 0;
  align-items: baseline;
  gap: 5px;
  justify-content: flex-end;
}

.requisites__name,
.requisites__address {
  grid-column: 1 / -1;
}

.requisites dt {
  color: var(--text-faint);
  font-size: 0.6rem;
  font-weight: 650;
  letter-spacing: 0.06em;
  line-height: 1.3;
  text-transform: uppercase;
  white-space: nowrap;
}

.requisites dd {
  margin: 0;
  overflow-wrap: anywhere;
  color: var(--text-muted);
  font-size: 0.75rem;
  line-height: 1.45;
}

.requisites__name dd {
  color: var(--text-strong);
  font-size: 0.83rem;
  font-weight: 640;
}

.requisites dd.mono {
  font-size: 0.68rem;
}

.requisites a {
  color: var(--text-muted);
  text-decoration: none;
}

.requisites a:hover {
  color: var(--brand-strong);
  text-decoration: underline;
  text-underline-offset: 3px;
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

.order-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 356px;
  align-items: start;
  gap: 24px;
  margin-top: 24px;
}

.order-layout__main,
.order-layout__aside {
  min-width: 0;
}

.order-layout__aside {
  align-self: stretch;
}

.loading-block {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 46vh;
  color: var(--text-muted);
  font-size: 0.95rem;
}

.loading-block__spinner {
  width: 20px;
  height: 20px;
  animation: spin 850ms linear infinite;
}

.load-error {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  max-width: 650px;
  margin: 28px auto 0;
  padding: 34px;
}

.load-error__icon {
  display: grid;
  width: 46px;
  height: 46px;
  place-items: center;
  border-radius: 14px;
  color: var(--brand-strong);
  background: var(--brand-soft);
}

.load-error__icon :deep(svg) {
  width: 24px;
  height: 24px;
}

.load-error h1 {
  margin: 0;
  color: var(--text-strong);
  font-size: 1.7rem;
  font-weight: 660;
  letter-spacing: -0.03em;
}

.load-error p:not(.eyebrow) {
  margin: 0 0 8px;
  color: var(--text-muted);
  font-size: 0.92rem;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 980px) {
  .order-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
    margin-top: 18px;
  }

  .order-layout__aside {
    order: -1;
  }

  .order-layout__main :deep(.items-section) {
    margin-top: 26px;
  }
}

@media (max-width: 1100px) {
  .page-heading__row {
    flex-direction: column;
  }

  .requisites {
    justify-content: start;
    margin-top: 0;
  }

  .requisites > div {
    justify-content: flex-start;
  }
}

@media (max-width: 640px) {
  .back-link {
    margin-top: 17px;
  }

  .page-heading {
    padding-top: 9px;
  }

  .page-heading__row {
    align-items: flex-start;
    gap: 10px 14px;
  }

  .requisites {
    grid-template-columns: repeat(2, max-content);
  }

  .requisites__name,
  .requisites__address {
    grid-column: 1 / -1;
  }

  .load-error {
    margin-top: 18px;
    padding: 25px 21px;
  }
}
</style>
