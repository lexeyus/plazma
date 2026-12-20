<script setup lang="ts">
import type { DraftRow, EditPayload, Order } from "~/types/order";
import { formatKopecks } from "~/utils/money";
import {
  apiErrorMessage,
  draftFromOrder,
  draftTotal,
  isDraftChanged,
  toEditPayload,
  validateDraft,
} from "~/utils/workflow";

const props = defineProps<{
  order: Order;
  save: (payload: EditPayload) => Promise<Order>;
}>();
const emit = defineEmits<{ saved: [order: Order] }>();
const open = defineModel<boolean>("open", { default: false });

const draft = ref<DraftRow[]>([]);
const saving = ref(false);
const errorMessage = ref("");
const showReload = ref(false);
const toast = useToast();

watch(
  open,
  (isOpen) => {
    if (!isOpen) return;
    draft.value = draftFromOrder(props.order);
    errorMessage.value = "";
    showReload.value = false;
    saving.value = false;
  },
  { immediate: true },
);

const changed = computed(() => isDraftChanged(draft.value));
const validationMessage = computed(() => (changed.value ? validateDraft(draft.value) : null));
const previewTotal = computed<number | null>(() => {
  if (!draft.value.some((row) => row.included)) return null;
  const hasInvalidQuantity = draft.value.some(
    (row) => row.included && (!Number.isInteger(row.quantity) || row.quantity < 1 || row.quantity > 999),
  );
  if (hasInvalidQuantity) return null;
  return draftTotal(draft.value);
});
const canSave = computed(() => changed.value && !validationMessage.value && !saving.value);

function adjustQuantity(row: DraftRow, delta: number): void {
  const current = Number.isFinite(row.quantity) ? Math.trunc(row.quantity) : 1;
  row.quantity = Math.min(999, Math.max(1, current + delta));
}

function quantityValue(row: DraftRow): string {
  return Number.isFinite(row.quantity) ? String(row.quantity) : "";
}

function onQuantityInput(row: DraftRow, value: string | number | undefined): void {
  const raw = value === undefined ? "" : String(value);
  row.quantity = raw === "" ? Number.NaN : Number(raw);
}

function isConflict(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { statusCode?: number; status?: number; response?: { status?: number } };
  return (candidate.statusCode ?? candidate.status ?? candidate.response?.status) === 409;
}

async function saveDraft(): Promise<void> {
  if (!canSave.value) return;
  saving.value = true;
  errorMessage.value = "";
  showReload.value = false;
  try {
    const next = await props.save(toEditPayload(props.order, draft.value));
    emit("saved", next);
    toast.add({
      title: "Изменения сохранены",
      description: `Заявка перешла в «Подбираем товары» · предварительный итог ${formatKopecks(next.totalKopecks)}`,
      color: "success",
    });
    open.value = false;
  } catch (error) {
    errorMessage.value = apiErrorMessage(error, "Не удалось сохранить изменения. Попробуйте ещё раз.");
    showReload.value = isConflict(error);
  } finally {
    saving.value = false;
  }
}

function reloadPage(): void {
  window.location.reload();
}
</script>

<template>
  <USlideover
    v-model:open="open"
    title="Изменение заказа"
    description="Количество и состав оценённых позиций. Изменения вступят в силу после сохранения."
    :dismissible="!saving"
  >
    <template #body>
      <div class="grid gap-4">
        <UAlert color="info" icon="i-lucide-pencil-line">
          <template #description>
            <p class="m-0 text-sm leading-relaxed">
              После сохранения заявка перейдёт в статус «Подбираем товары»: мы заново проверим новый состав и сформируем предложение. Сумма станет предварительной; счёт по новому предложению появится после его готовности.
            </p>
          </template>
        </UAlert>

        <UAlert
          v-if="errorMessage"
          color="error"
          icon="i-lucide-circle-alert"
          title="Не удалось сохранить изменения"
          :description="errorMessage"
          role="alert"
        >
          <template v-if="showReload" #actions>
            <UButton
              color="error"
              variant="subtle"
              size="sm"
              label="Обновить страницу"
              @click="reloadPage"
            />
          </template>
        </UAlert>

        <div class="grid gap-2.5" role="group" aria-label="Позиции, доступные для изменения">
          <article
            v-for="row in draft"
            :key="row.position"
            class="grid gap-3 rounded-2xl border p-3.5 max-sm:p-3"
            :class="row.included ? 'border-default bg-default' : 'border-dashed border-accented bg-muted/30'"
            data-testid="draft-row"
            :data-status="row.included ? 'included' : 'removed'"
          >
            <div class="flex min-w-0 items-start gap-2.5">
              <span class="pt-0.5 font-mono text-xs text-dimmed tabular-nums" aria-hidden="true">
                {{ String(row.position).padStart(2, "0") }}
              </span>
              <div class="min-w-0">
                <p class="m-0 text-sm leading-snug font-semibold wrap-anywhere text-highlighted">{{ row.supplierName }}</p>
                <p class="mt-1 mb-0 flex flex-wrap gap-x-1 gap-y-0.5 text-xs leading-snug text-muted">
                  <span v-if="row.supplierSku" class="font-mono text-xs">Артикул {{ row.supplierSku }}</span>
                  <span v-if="row.supplierSku" aria-hidden="true">·</span>
                  <span><span class="tabular-nums">{{ formatKopecks(row.unitPriceKopecks) }}</span> за {{ row.unit }}</span>
                </p>
              </div>
            </div>

            <div
              v-if="row.included"
              class="flex flex-wrap items-center justify-between gap-2.5 ps-6 max-sm:ps-0"
            >
              <div class="inline-flex items-center overflow-hidden rounded-xl border border-default bg-default" role="group" :aria-label="`Количество: ${row.supplierName}`">
                <UButton
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  square
                  icon="i-lucide-minus"
                  class="h-8 w-8 rounded-none px-0 py-0"
                  :aria-label="`Уменьшить количество: ${row.supplierName}`"
                  :disabled="!Number.isFinite(row.quantity) || row.quantity <= 1"
                  @click="adjustQuantity(row, -1)"
                />
                <UInput
                  class="w-11"
                  :ui="{ base: 'h-8 rounded-none border-x border-default px-1 text-center text-sm tabular-nums ring-0' }"
                  type="number"
                  inputmode="numeric"
                  min="1"
                  max="999"
                  step="1"
                  :aria-label="`Количество позиции ${row.position}: ${row.supplierName}`"
                  :aria-invalid="Number.isFinite(row.quantity) && row.quantity >= 1 && row.quantity <= 999 ? undefined : true"
                  :model-value="quantityValue(row)"
                  @update:model-value="onQuantityInput(row, $event)"
                />
                <UButton
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  square
                  icon="i-lucide-plus"
                  class="h-8 w-8 rounded-none px-0 py-0"
                  :aria-label="`Увеличить количество: ${row.supplierName}`"
                  :disabled="!Number.isFinite(row.quantity) || row.quantity >= 999"
                  @click="adjustQuantity(row, 1)"
                />
              </div>
              <span class="ms-auto text-sm font-semibold tracking-tight whitespace-nowrap text-highlighted tabular-nums">
                {{ formatKopecks(row.quantity * row.unitPriceKopecks) }}
              </span>
              <UButton
                color="neutral"
                variant="link"
                size="sm"
                label="Убрать"
                @click="row.included = false"
              />
            </div>

            <div v-else class="flex items-center justify-between gap-3 ps-6 max-sm:ps-0">
              <UBadge color="neutral" variant="soft" size="sm" label="Исключена из заказа" />
              <UButton
                color="primary"
                variant="link"
                size="sm"
                label="Вернуть"
                @click="row.included = true"
              />
            </div>
          </article>
        </div>

        <UAlert
          v-if="validationMessage"
          color="error"
          icon="i-lucide-circle-alert"
          :description="validationMessage"
          role="alert"
        />
        <p class="m-0 text-xs leading-relaxed text-dimmed">
          Доступны только уже оценённые позиции. Новые товары и позиции без цены изменить нельзя.
        </p>
      </div>
    </template>

    <template #footer>
      <div class="grid w-full gap-2">
        <div
          class="flex flex-wrap items-center gap-2 text-sm text-muted"
          data-testid="edit-footer-totals"
        >
          <span class="text-dimmed">Было <span class="tabular-nums">{{ formatKopecks(order.totalKopecks) }}</span></span>
          <UIcon name="i-lucide-arrow-right" class="size-3.5 text-dimmed" aria-hidden="true" />
          <span>Станет <strong class="text-lg font-bold tracking-tight text-highlighted tabular-nums">{{ formatKopecks(previewTotal ?? undefined) }}</strong></span>
        </div>
        <p class="m-0 text-xs text-dimmed">
          После сохранения заявка вернётся в подбор. Счёт появится после готовности нового предложения.
        </p>
        <div class="mt-1 flex flex-wrap justify-end gap-2 max-sm:flex-col">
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
            icon="i-lucide-check"
            label="Сохранить изменения"
            :loading="saving"
            :disabled="!canSave"
            class="max-sm:w-full"
            @click="saveDraft"
          />
        </div>
      </div>
    </template>
  </USlideover>
</template>
