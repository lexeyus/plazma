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

function onQuantityInput(row: DraftRow, event: Event): void {
  const raw = (event.target as HTMLInputElement).value;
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
    :ui="{ content: 'w-full sm:max-w-[590px]' }"
  >
    <template #body>
      <div class="edit-drawer">
        <div class="edit-drawer__note">
          <UIcon name="i-lucide-pencil-line" aria-hidden="true" />
          <p>
            После сохранения заявка перейдёт в статус «Подбираем товары»: мы заново проверим новый состав и сформируем предложение. Сумма станет предварительной; счёт по новому предложению появится после его готовности.
          </p>
        </div>

        <UAlert
          v-if="errorMessage"
          color="error"
          variant="subtle"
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

        <div class="edit-drawer__list" role="group" aria-label="Позиции, доступные для изменения">
          <article
            v-for="row in draft"
            :key="row.position"
            class="draft-row"
            :class="{ 'draft-row--removed': !row.included }"
          >
            <div class="draft-row__main">
              <span class="draft-row__pos mono" aria-hidden="true">{{ String(row.position).padStart(2, "0") }}</span>
              <div class="draft-row__info">
                <p class="draft-row__name">{{ row.supplierName }}</p>
                <p class="draft-row__meta">
                  <span v-if="row.supplierSku" class="mono">Артикул {{ row.supplierSku }}</span>
                  <span v-if="row.supplierSku" aria-hidden="true">·</span>
                  <span><span class="money">{{ formatKopecks(row.unitPriceKopecks) }}</span> за {{ row.unit }}</span>
                </p>
              </div>
            </div>

            <div v-if="row.included" class="draft-row__controls">
              <div class="qty-stepper" role="group" :aria-label="`Количество: ${row.supplierName}`">
                <button
                  type="button"
                  class="qty-button"
                  :aria-label="`Уменьшить количество: ${row.supplierName}`"
                  :disabled="!Number.isFinite(row.quantity) || row.quantity <= 1"
                  @click="adjustQuantity(row, -1)"
                >
                  <UIcon name="i-lucide-minus" aria-hidden="true" />
                </button>
                <input
                  class="qty-input"
                  type="number"
                  inputmode="numeric"
                  min="1"
                  max="999"
                  step="1"
                  :aria-label="`Количество позиции ${row.position}: ${row.supplierName}`"
                  :aria-invalid="Number.isFinite(row.quantity) && row.quantity >= 1 && row.quantity <= 999 ? undefined : true"
                  :value="Number.isFinite(row.quantity) ? row.quantity : ''"
                  @input="onQuantityInput(row, $event)"
                >
                <button
                  type="button"
                  class="qty-button"
                  :aria-label="`Увеличить количество: ${row.supplierName}`"
                  :disabled="!Number.isFinite(row.quantity) || row.quantity >= 999"
                  @click="adjustQuantity(row, 1)"
                >
                  <UIcon name="i-lucide-plus" aria-hidden="true" />
                </button>
              </div>
              <span class="draft-row__sum money">{{ formatKopecks(row.quantity * row.unitPriceKopecks) }}</span>
              <button type="button" class="text-button" @click="row.included = false">Убрать</button>
            </div>

            <div v-else class="draft-row__removed">
              <UBadge color="neutral" variant="soft" size="sm" label="Исключена из заказа" />
              <button type="button" class="text-button text-button--blue" @click="row.included = true">Вернуть</button>
            </div>
          </article>
        </div>

        <p v-if="validationMessage" class="edit-drawer__validation" role="alert">
          <UIcon name="i-lucide-circle-alert" aria-hidden="true" />
          {{ validationMessage }}
        </p>
        <p class="edit-drawer__fine">
          Доступны только уже оценённые позиции. Новые товары и позиции без цены изменить нельзя.
        </p>
      </div>
    </template>

    <template #footer>
      <div class="edit-footer">
        <div class="edit-footer__totals">
          <span class="edit-footer__was">Было <span class="money">{{ formatKopecks(order.totalKopecks) }}</span></span>
          <UIcon name="i-lucide-arrow-right" aria-hidden="true" />
          <span>Станет <strong class="money">{{ formatKopecks(previewTotal ?? undefined) }}</strong></span>
        </div>
        <p class="edit-footer__note">После сохранения заявка вернётся в подбор. Счёт появится после готовности нового предложения.</p>
        <div class="edit-footer__actions">
          <UButton
            color="neutral"
            variant="ghost"
            label="Отмена"
            :disabled="saving"
            @click="open = false"
          />
          <UButton
            color="primary"
            icon="i-lucide-check"
            label="Сохранить изменения"
            :loading="saving"
            :disabled="!canSave"
            @click="saveDraft"
          />
        </div>
      </div>
    </template>
  </USlideover>
</template>

<style scoped>
.edit-drawer {
  display: grid;
  gap: 16px;
}

.edit-drawer__note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 13px;
  border: 1px solid #dceaff;
  border-radius: 14px;
  color: #365d8b;
  background: var(--brand-softer);
  font-size: 0.81rem;
  line-height: 1.5;
}

.edit-drawer__note :deep(svg) {
  width: 17px;
  height: 17px;
  flex: 0 0 auto;
  margin-top: 2px;
  color: var(--brand-strong);
}

.edit-drawer__note p {
  margin: 0;
}

.edit-drawer__list {
  display: grid;
  gap: 9px;
}

.draft-row {
  display: grid;
  gap: 11px;
  padding: 13px 13px 13px 14px;
  border: 1px solid var(--line);
  border-radius: 15px;
  background: #fff;
}

.draft-row--removed {
  border-style: dashed;
  background: #fbfcfe;
}

.draft-row__main {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  min-width: 0;
}

.draft-row__pos {
  padding-top: 2px;
  color: var(--text-faint);
  font-size: 0.67rem;
}

.draft-row__info {
  min-width: 0;
}

.draft-row__name {
  margin: 0;
  color: var(--text-strong);
  font-size: 0.86rem;
  font-weight: 610;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.draft-row__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin: 5px 0 0;
  color: var(--text-muted);
  font-size: 0.69rem;
  line-height: 1.4;
}

.draft-row__meta .mono {
  font-size: 0.65rem;
}

.draft-row__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-left: 25px;
}

.qty-stepper {
  display: inline-flex;
  align-items: center;
  overflow: hidden;
  border: 1px solid #ccdbea;
  border-radius: 11px;
  background: #fff;
}

.qty-button {
  display: grid;
  width: 33px;
  height: 33px;
  place-items: center;
  border: 0;
  color: var(--text-base);
  background: #f7faff;
  transition: background 120ms ease;
}

.qty-button:hover:not(:disabled) {
  background: var(--brand-soft);
}

.qty-button:disabled {
  cursor: not-allowed;
  opacity: 0.35;
}

.qty-button :deep(svg) {
  width: 14px;
  height: 14px;
}

.qty-input {
  width: 45px;
  height: 33px;
  padding: 0 2px;
  border: 0;
  border-right: 1px solid var(--line-soft);
  border-left: 1px solid var(--line-soft);
  outline: none;
  color: var(--text-strong);
  background: #fff;
  font: inherit;
  font-size: 0.86rem;
  font-variant-numeric: tabular-nums;
  text-align: center;
  appearance: textfield;
}

.qty-input:focus-visible {
  outline: 2px solid rgba(29, 122, 252, 0.5);
  outline-offset: -2px;
}

.qty-input::-webkit-inner-spin-button,
.qty-input::-webkit-outer-spin-button {
  margin: 0;
  appearance: none;
}

.draft-row__sum {
  margin-left: auto;
  color: var(--text-strong);
  font-size: 0.9rem;
  font-weight: 650;
  letter-spacing: -0.02em;
}

.text-button {
  padding: 4px 2px;
  border: 0;
  color: var(--text-muted);
  background: transparent;
  font: inherit;
  font-size: 0.76rem;
  font-weight: 600;
  text-decoration: underline;
  text-decoration-color: rgba(93, 111, 136, 0.38);
  text-underline-offset: 3px;
}

.text-button:hover {
  color: var(--danger);
}

.text-button--blue {
  color: var(--brand-strong);
}

.text-button--blue:hover {
  color: var(--brand-strong);
}

.draft-row__removed {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-left: 25px;
}

.edit-drawer__validation {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  color: var(--danger);
  font-size: 0.8rem;
  line-height: 1.45;
}

.edit-drawer__validation :deep(svg) {
  width: 16px;
  height: 16px;
  flex: 0 0 auto;
  margin-top: 2px;
}

.edit-drawer__fine {
  margin: 0;
  color: var(--text-faint);
  font-size: 0.72rem;
  line-height: 1.5;
}

.edit-footer {
  display: grid;
  width: 100%;
  gap: 8px;
}

.edit-footer__totals {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  color: var(--text-muted);
  font-size: 0.86rem;
}

.edit-footer__totals :deep(svg) {
  width: 14px;
  height: 14px;
  color: var(--text-faint);
}

.edit-footer__totals strong {
  color: var(--text-strong);
  font-size: 1.13rem;
  font-weight: 680;
  letter-spacing: -0.025em;
}

.edit-footer__was {
  color: var(--text-faint);
}

.edit-footer__note {
  margin: 0;
  color: var(--text-faint);
  font-size: 0.7rem;
}

.edit-footer__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}

@media (max-width: 520px) {
  .draft-row__controls,
  .draft-row__removed {
    padding-left: 0;
  }

  .edit-footer__actions {
    align-items: stretch;
  }

  .edit-footer__actions > * {
    flex: 1 1 100%;
  }
}
</style>
