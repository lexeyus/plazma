<script setup lang="ts">
import type { Order } from "~/types/order";
import { apiErrorMessage } from "~/utils/workflow";

const props = defineProps<{
  order: Order;
  cancel: (expectedRevision: number) => Promise<Order>;
}>();
const open = defineModel<boolean>("open", { default: false });
const saving = ref(false);
const errorMessage = ref("");
const toast = useToast();

const modalTitle = computed(() => `Отменить заказ № ${props.order.number}?`);
const isPaid = computed(() => props.order.paymentStatus === "paid");

watch(open, (isOpen) => {
  if (isOpen) errorMessage.value = "";
});

async function confirm(): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  errorMessage.value = "";
  try {
    await props.cancel(props.order.offerRevision);
    toast.add({
      title: "Заказ отменён",
      description: `Заявка № ${props.order.number} больше не обрабатывается.`,
      color: "success",
    });
    open.value = false;
  } catch (error) {
    errorMessage.value = apiErrorMessage(error, "Не удалось отменить заказ. Попробуйте ещё раз.");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="modalTitle"
    description="Это действие нельзя отменить."
    :dismissible="!saving"
  >
    <template #body>
      <div class="grid gap-3">
        <p class="m-0 text-sm leading-relaxed text-muted">
          Заявка перейдёт в «Отменено». После этого её нельзя будет редактировать, оплатить или вернуть в работу.
        </p>
        <UAlert
          v-if="isPaid"
          color="info"
          icon="i-lucide-wallet-cards"
          description="Заказ оплачен. Возврат будет оформлен автоматически."
          data-testid="cancel-refund-note"
        />
        <UAlert
          v-if="order.invoice"
          color="info"
          icon="i-lucide-info"
          description="Сформированный счёт останется доступен для скачивания."
        />
        <UAlert
          v-if="errorMessage"
          color="error"
          icon="i-lucide-circle-alert"
          :description="errorMessage"
          role="alert"
        />
      </div>
    </template>
    <template #footer>
      <UButton
        color="neutral"
        variant="ghost"
        label="Не отменять"
        :disabled="saving"
        class="max-sm:w-full"
        @click="open = false"
      />
      <UButton
        color="error"
        icon="i-lucide-circle-x"
        label="Отменить заказ"
        :loading="saving"
        class="max-sm:w-full"
        @click="confirm"
      />
    </template>
  </UModal>
</template>
