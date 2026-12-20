<script setup lang="ts">
import { computed, onMounted, ref } from "vue";

const {
  order,
  error,
  pending,
  refresh,
  scenarios,
  applyScenario,
  saveOrderChanges,
  demoPay,
} = await useOrder();

const demoOpen = ref(false);
const editorOpen = ref(false);
const payOpen = ref(false);
const hydrated = ref(false);
onMounted(() => {
  hydrated.value = true;
});
const currentScenario = computed(() => order.value?.demoScenario ?? null);

useHead({
  title: computed(() => (order.value ? `Заявка № ${order.value.number} — Кабинет покупателя` : "Кабинет покупателя")),
});
</script>

<template>
  <div class="app-shell" :data-hydrated="hydrated ? 'true' : 'false'">
    <a class="skip-link" href="#main-content">Перейти к содержанию</a>
    <AppHeader @open-demo="demoOpen = true" />

    <main id="main-content" class="app-container page-main" tabindex="-1">
      <TrainingNotice />

      <section v-if="error" class="surface-card load-error" role="alert">
        <div class="load-error__icon" aria-hidden="true"><UIcon name="i-lucide-cloud-off" /></div>
        <p class="eyebrow">Заявка № 853933</p>
        <h1>Не удалось загрузить заявку</h1>
        <p>Сервис не ответил. Проверьте соединение и попробуйте ещё раз — данные демо-сессии сохранятся.</p>
        <UButton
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
    </main>

    <footer class="app-container site-footer">
      <p>
        Учебный прототип кабинета покупателя. Реквизиты, товары и документы вымышлены — не для реальных платежей.
      </p>
      <a href="#main-content">Наверх ↑</a>
    </footer>

    <OrderEditDrawer
      v-if="order"
      v-model:open="editorOpen"
      :order="order"
      :save="saveOrderChanges"
    />
    <DemoPanel
      v-model:open="demoOpen"
      :scenarios="scenarios"
      :current-scenario="currentScenario"
      :apply="applyScenario"
    />
    <DemoPayModal v-if="order" v-model:open="payOpen" :order="order" :pay="demoPay" />
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  padding-bottom: 26px;
}

.skip-link {
  position: fixed;
  top: -80px;
  left: 16px;
  z-index: 100;
  padding: 10px 14px;
  border-radius: 10px;
  color: #fff;
  background: var(--brand-strong);
  font-size: 0.85rem;
  font-weight: 600;
  text-decoration: none;
}

.skip-link:focus {
  top: 12px;
}

.page-main {
  padding-top: 0;
  padding-bottom: 36px;
}

.page-main:focus {
  outline: none;
}

.page-heading {
  padding-top: 30px;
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
  margin: 44px auto 0;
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

.site-footer {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding-top: 22px;
  border-top: 1px solid var(--line);
  color: var(--text-faint);
  font-size: 0.73rem;
  line-height: 1.5;
}

.site-footer p {
  max-width: 760px;
  margin: 0;
}

.site-footer a {
  flex: 0 0 auto;
  color: var(--text-muted);
  font-weight: 600;
  text-decoration: none;
}

.site-footer a:hover {
  color: var(--brand-strong);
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
  .page-heading {
    padding-top: 23px;
  }

  .page-heading__row {
    align-items: flex-start;
    gap: 10px 14px;
  }

  .page-heading__lead {
    margin-top: 8px;
    font-size: 0.9rem;
  }

  .site-footer {
    flex-direction: column;
    gap: 9px;
  }

  .load-error {
    margin-top: 24px;
    padding: 25px 21px;
  }
}
</style>
