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
const modalTitle = computed(() => `Оплата заявки № ${props.order.number}`);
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
      title: "Оплата подтверждена",
      description: "Заявка перешла в статус «Заказ в работе».",
      color: "success",
    });
    open.value = false;
  } catch (error) {
    errorMessage.value = apiErrorMessage(error, "Не удалось подтвердить оплату. Попробуйте ещё раз.");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="modalTitle"
    :dismissible="!saving"
  >
    <template #body>
      <div class="grid gap-4">
        <p class="m-0 text-base font-semibold text-highlighted">Проверьте состав</p>
        <section
          v-if="excludedItems.length"
          class="rounded-2xl border-2 border-error/70 bg-error/5 p-3.5"
          aria-label="Товары, которые не вошли в счёт"
          data-testid="pay-excluded"
        >
          <ul class="m-0 grid list-none gap-1.5 p-0">
            <li v-for="item in excludedItems" :key="item.position">
              <span class="flex min-w-0 items-center gap-2.5 rounded-xl border border-error/25 bg-default p-1.5">
                <span class="grid size-12 flex-none place-items-center overflow-hidden rounded-lg bg-error/10">
                  <NuxtImg
                    :src="item.imageUrl"
                    :alt="item.clientName"
                    width="56"
                    height="56"
                    format="webp"
                    fit="contain"
                    loading="lazy"
                    class="size-full object-contain p-1 mix-blend-multiply"
                  />
                </span>
                <span class="flex min-w-0 flex-col gap-0.5">
                  <span class="text-sm leading-snug font-medium text-default">{{ item.clientName }}</span>
                  <span class="text-xs leading-snug text-error">{{ item.quantity }} {{ item.unit }} · {{ excludedLabel(item.status) }}</span>
                </span>
              </span>
            </li>
          </ul>
        </section>

        <div class="flex items-baseline justify-between gap-4 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3.5 text-sm text-muted">
          <span>Сумма к оплате</span>
          <strong class="text-2xl font-semibold tracking-tight whitespace-nowrap text-highlighted tabular-nums">
            {{ formatKopecks(order.totalKopecks) }}
          </strong>
        </div>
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
        label="Отмена"
        :disabled="saving"
        class="max-sm:w-full"
        @click="open = false"
      />
      <UButton
        color="primary"
        icon="i-lucide-credit-card"
        label="Подтвердить оплату"
        :loading="saving"
        class="max-sm:w-full"
        @click="confirm"
      />
    </template>
  </UModal>
</template>
