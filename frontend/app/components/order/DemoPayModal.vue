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
