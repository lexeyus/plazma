<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import type { ClarificationChoiceValue, ClarificationDraft } from "~/types/order";
import { getPreviewTotalKopecks, toClarificationPayload } from "~/utils/clarification";
import { apiErrorMessage } from "~/utils/workflow";

const route = useRoute();
const orderNumber = computed(() => String(route.params.number ?? ""));
const { order, error, pending, refresh, saveOrderChanges, cancelOrder, demoPay, confirmClarification } =
  await useOrder(orderNumber);

const editorOpen = ref(false);
const payOpen = ref(false);
const cancelOpen = ref(false);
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
      description: "Заявка перешла в «Подбираем товары» — проверим состав и сформируем предложение.",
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
  <div class="min-w-0" data-testid="order-page" :data-hydrated="hydrated ? 'true' : 'false'">
    <UButton
      to="/"
      color="neutral"
      variant="link"
      size="sm"
      icon="i-lucide-arrow-left"
      label="Все заказы"
      class="mt-5 justify-start px-0"
      data-testid="back-link"
    />

    <AppStatePanel
      v-if="error"
      role="alert"
      icon="i-lucide-cloud-off"
      :title="isNotFound ? 'Заявка не найдена' : 'Не удалось загрузить заявку'"
      :description="isNotFound
        ? `Заявка № ${orderNumber}. Возможно, номер указан неверно или заявка недоступна в этой демо-сессии.`
        : 'Сервис не ответил. Проверьте соединение и попробуйте ещё раз — данные демо-сессии сохранятся.'"
      class="max-w-2xl"
    >
      <template #actions>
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
      </template>
    </AppStatePanel>

    <template v-else-if="order">
      <header class="pt-3.5 max-sm:pt-2">
        <div class="mt-1 flex flex-wrap items-start justify-between gap-x-6 gap-y-3 max-xl:flex-col">
          <h1 class="m-0 text-4xl leading-tight font-bold tracking-tight text-highlighted sm:text-5xl">
            Заявка <span class="font-medium text-muted">№ {{ order.number }}</span>
          </h1>

          <dl
            class="m-0 mt-2 grid max-w-2xl grid-cols-[repeat(3,auto)] justify-end gap-x-4 gap-y-1.5 max-xl:mt-0 max-xl:justify-start max-md:grid-cols-[repeat(2,auto)]"
            aria-label="Реквизиты плательщика"
            data-testid="requisites"
          >
            <div class="col-span-full flex min-w-0 items-baseline justify-end gap-1.5 max-xl:justify-start">
              <dt class="sr-only">Плательщик</dt>
              <dd class="m-0 text-sm font-semibold text-highlighted">{{ order.payer.name }}</dd>
            </div>
            <div class="flex min-w-0 items-baseline justify-end gap-1.5 max-xl:justify-start">
              <dt class="text-xs font-semibold tracking-wide text-dimmed uppercase whitespace-nowrap">ИНН</dt>
              <dd class="m-0 font-mono text-xs tabular-nums text-muted">{{ order.payer.inn }}</dd>
            </div>
            <div class="flex min-w-0 items-baseline justify-end gap-1.5 max-xl:justify-start">
              <dt class="text-xs font-semibold tracking-wide text-dimmed uppercase whitespace-nowrap">КПП</dt>
              <dd class="m-0 font-mono text-xs tabular-nums text-muted">{{ order.payer.kpp }}</dd>
            </div>
            <div class="flex min-w-0 items-baseline justify-end gap-1.5 max-xl:justify-start">
              <dt class="text-xs font-semibold tracking-wide text-dimmed uppercase whitespace-nowrap">Email</dt>
              <dd class="m-0 text-xs wrap-anywhere text-muted">
                <a class="text-muted hover:text-primary hover:underline hover:underline-offset-4" :href="`mailto:${order.payer.email}`">
                  {{ order.payer.email }}
                </a>
              </dd>
            </div>
            <div class="col-span-full flex min-w-0 items-baseline justify-end gap-1.5 max-xl:justify-start">
              <dt class="text-xs font-semibold tracking-wide text-dimmed uppercase whitespace-nowrap">Адрес</dt>
              <dd class="m-0 text-xs wrap-anywhere text-muted">{{ order.payer.address }}</dd>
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

      <div class="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_356px] max-lg:mt-4 max-lg:gap-0">
        <div class="min-w-0">
          <OrderItems
            :order="order"
            :draft="clarificationDraft"
            @select="selectClarification"
          />
        </div>
        <aside class="min-w-0 self-stretch max-lg:order-first" aria-label="Сумма заказа и оплата">
          <OrderSummary
            :order="order"
            :preview-total-kopecks="previewTotalKopecks"
            @open-edit="editorOpen = true"
            @open-pay="payOpen = true"
            @open-cancel="cancelOpen = true"
          />
        </aside>
      </div>
    </template>

    <AppStatePanel
      v-else
      loading
      icon="i-lucide-loader-circle"
      title="Загружаем заявку…"
      aria-live="polite"
    />

    <OrderEditDrawer
      v-if="order"
      v-model:open="editorOpen"
      :order="order"
      :save="saveOrderChanges"
    />
    <DemoPayModal v-if="order" v-model:open="payOpen" :order="order" :pay="demoPay" />
    <OrderCancelModal v-if="order" v-model:open="cancelOpen" :order="order" :cancel="cancelOrder" />
  </div>
</template>