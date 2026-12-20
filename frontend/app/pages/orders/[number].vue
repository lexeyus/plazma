<script setup lang="ts">
import { computed, onMounted, ref } from "vue";

const route = useRoute();
const orderNumber = computed(() => String(route.params.number ?? ""));
const { order, error, pending, refresh, saveOrderChanges, demoPay } = await useOrder(orderNumber);

const editorOpen = ref(false);
const payOpen = ref(false);
const hydrated = ref(false);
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
        <p class="eyebrow">Кабинет покупателя</p>
        <div class="page-heading__row">
          <h1>Заявка <span class="page-heading__number">№ {{ order.number }}</span></h1>
          <UBadge
            color="neutral"
            variant="soft"
            icon="i-lucide-shield-check"
            label="Учебные данные"
          />
        </div>
        <p class="page-heading__lead">
          Здесь видно, что уже сделано, что происходит сейчас и что будет дальше.
        </p>
      </header>

      <OrderHero :order="order" @open-edit="editorOpen = true" @open-pay="payOpen = true" />
      <StatusTimeline :order="order" />

      <div class="order-layout">
        <div class="order-layout__main">
          <OrderItems :order="order" />
        </div>
        <aside class="order-layout__aside" aria-label="Итог, оплата и реквизиты">
          <OrderSummary :order="order" @open-edit="editorOpen = true" @open-pay="payOpen = true" />
          <PayerCard :payer="order.payer" />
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
  align-items: center;
  gap: 14px 18px;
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

.page-heading__lead {
  margin: 10px 0 0;
  color: var(--text-muted);
  font-size: 0.97rem;
  line-height: 1.55;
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

  .page-heading__lead {
    margin-top: 8px;
    font-size: 0.9rem;
  }

  .load-error {
    margin-top: 18px;
    padding: 25px 21px;
  }
}
</style>
