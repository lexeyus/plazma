<script setup lang="ts">
import type { Order } from "~/types/order";
import { formatKopecks } from "~/utils/money";
import { apiErrorMessage } from "~/utils/workflow";

const props = defineProps<{
  order: Order;
  pay: (expectedRevision: number) => Promise<Order>;
}>();
const emit = defineEmits<{ paid: [order: Order] }>();
const open = defineModel<boolean>("open", { default: false });
const saving = ref(false);
const errorMessage = ref("");
const toast = useToast();
const excludedItems = computed(() => props.order.items.filter((item) => item.status !== "matched"));
const excludedLabel = computed(() => {
  const labels: Record<string, string> = {
    pending: "ожидает подбора",
    not_offered: "не вошла в предложение",
    removed: "исключена вами",
    clarification: "требует уточнения",
  };
  return (status: string) => labels[status] ?? "не входит в счёт";
});

watch(open, (isOpen) => {
  if (isOpen) errorMessage.value = "";
});

async function confirm(): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  errorMessage.value = "";
  try {
    const next = await props.pay(props.order.offerRevision);
    emit("paid", next);
    toast.add({
      title: "Оплата отмечена в демо-режиме",
      description: "Заявка перешла в статус «Заказ в работе».",
      color: "success",
    });
    open.value = false;
  } catch (error) {
    errorMessage.value = apiErrorMessage(error, "Не удалось показать демо-оплату. Попробуйте ещё раз.");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="Оплата в учебном прототипе"
    description="Это демонстрация перехода, а не платёжная форма."
    :dismissible="!saving"
    :ui="{ content: 'sm:max-w-[510px]' }"
  >
    <template #body>
      <div class="pay-modal">
        <section v-if="excludedItems.length" class="pay-excluded" aria-labelledby="pay-excluded-title">
          <div class="pay-excluded__head">
            <span class="pay-excluded__icon" aria-hidden="true"><UIcon name="i-lucide-triangle-alert" /></span>
            <div>
              <p class="pay-excluded__eyebrow">Проверьте состав</p>
              <h3 id="pay-excluded-title">Некоторые товары не вошли в счёт</h3>
            </div>
          </div>
          <p class="pay-excluded__text">
            В оплату войдут только подобранные позиции. Перечисленные ниже товары в счёт не включены.
          </p>
          <ul class="pay-excluded__list">
            <li v-for="item in excludedItems" :key="item.position">
              <span class="pay-excluded__thumb">
                <NuxtImg
                  :src="item.imageUrl"
                  :alt="item.clientName"
                  width="56"
                  height="56"
                  format="webp"
                  fit="contain"
                  loading="lazy"
                />
              </span>
              <span class="pay-excluded__copy">
                <span class="pay-excluded__name">{{ item.clientName }}</span>
                <span class="pay-excluded__meta">
                  {{ item.quantity }} {{ item.unit }} · {{ excludedLabel(item.status) }}
                </span>
              </span>
            </li>
          </ul>
        </section>

        <div class="pay-modal__amount-row">
          <span>Сумма к оплате</span>
          <strong class="money">{{ formatKopecks(order.totalKopecks) }}</strong>
        </div>
        <p class="pay-modal__text">
          Реальный платёжный шлюз не подключён, деньги не списываются. Кнопка ниже только показывает, как заявка перейдёт в следующий этап после оплаты.
        </p>
        <ul class="pay-modal__checklist">
          <li><UIcon name="i-lucide-check" aria-hidden="true" /><span>Статус оплаты станет «Оплачено»</span></li>
          <li><UIcon name="i-lucide-check" aria-hidden="true" /><span>Заявка перейдёт в «Заказ в работе»</span></li>
          <li><UIcon name="i-lucide-check" aria-hidden="true" /><span>Редактирование заказа станет недоступно</span></li>
        </ul>
        <UAlert
          v-if="errorMessage"
          color="error"
          variant="subtle"
          icon="i-lucide-circle-alert"
          :description="errorMessage"
          role="alert"
        />
      </div>
    </template>
    <template #footer>
      <div class="pay-modal__footer">
        <UButton
          color="neutral"
          variant="ghost"
          label="Отмена"
          :disabled="saving"
          @click="open = false"
        />
        <UButton
          color="primary"
          icon="i-lucide-credit-card"
          label="Подтвердить демо-оплату"
          :loading="saving"
          @click="confirm"
        />
      </div>
    </template>
  </UModal>
</template>

<style scoped>
.pay-modal {
  display: grid;
  gap: 16px;
}

.pay-excluded {
  padding: 14px 14px 13px;
  border: 2px solid #d85a52;
  border-radius: 15px;
  background: #fff7f6;
}

.pay-excluded__head {
  display: flex;
  align-items: flex-start;
  gap: 9px;
}

.pay-excluded__icon {
  display: grid;
  width: 30px;
  height: 30px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 9px;
  color: var(--danger);
  background: #ffe3df;
}

.pay-excluded__icon :deep(svg) {
  width: 17px;
  height: 17px;
}

.pay-excluded__eyebrow {
  margin: 0;
  color: var(--danger);
  font-size: 0.63rem;
  font-weight: 700;
  letter-spacing: 0.075em;
  text-transform: uppercase;
}

.pay-excluded h3 {
  margin: 2px 0 0;
  color: #772c26;
  font-size: 0.93rem;
  font-weight: 670;
  line-height: 1.35;
}

.pay-excluded__text {
  margin: 8px 0 9px;
  color: #73443f;
  font-size: 0.77rem;
  line-height: 1.45;
}

.pay-excluded__list {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.pay-excluded__list li {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  padding: 6px 7px;
  border: 1px solid #f0cac4;
  border-radius: 11px;
  background: #fffdfd;
}

.pay-excluded__thumb {
  display: grid;
  width: 47px;
  height: 47px;
  flex: 0 0 auto;
  place-items: center;
  overflow: hidden;
  border-radius: 9px;
  background: #fff3ef;
}

.pay-excluded__thumb :deep(img) {
  width: 100%;
  height: 100%;
  padding: 3px;
  object-fit: contain;
  mix-blend-mode: multiply;
}

.pay-excluded__copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
}

.pay-excluded__name {
  color: var(--text-base);
  font-size: 0.78rem;
  font-weight: 590;
  line-height: 1.4;
}

.pay-excluded__meta {
  color: var(--danger);
  font-size: 0.68rem;
  line-height: 1.35;
}

.pay-modal__amount-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding: 15px 16px;
  border: 1px solid #dbeaff;
  border-radius: 15px;
  color: var(--text-muted);
  background: var(--brand-softer);
  font-size: 0.83rem;
}

.pay-modal__amount-row strong {
  color: var(--text-strong);
  font-size: 1.45rem;
  font-weight: 670;
  letter-spacing: -0.035em;
}

.pay-modal__text {
  margin: 0;
  color: var(--text-muted);
  font-size: 0.9rem;
  line-height: 1.55;
}

.pay-modal__checklist {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--text-base);
  font-size: 0.83rem;
}

.pay-modal__checklist li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.pay-modal__checklist :deep(svg) {
  width: 16px;
  height: 16px;
  flex: 0 0 auto;
  margin-top: 2px;
  color: var(--success);
}

.pay-modal__footer {
  display: flex;
  flex-wrap: wrap;
  width: 100%;
  justify-content: flex-end;
  gap: 8px;
}

@media (max-width: 480px) {
  .pay-modal__footer {
    align-items: stretch;
  }

  .pay-modal__footer > * {
    flex: 1 1 100%;
  }
}
</style>
