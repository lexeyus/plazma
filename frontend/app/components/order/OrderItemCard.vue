<script setup lang="ts">
import type {
  ClarificationChoiceValue,
  ClarificationDraft,
  ItemStatus,
  Order,
  OrderItem,
  UiColor,
} from "~/types/order";
import { formatKopecks } from "~/utils/money";
import { getClarificationLineTotal, getSelectedClarificationOption } from "~/utils/clarification";

const props = defineProps<{
  order: Order;
  item: OrderItem;
  draft: ClarificationDraft;
}>();
const emit = defineEmits<{ select: [position: number, choice: ClarificationChoiceValue] }>();

const failedImage = ref(false);
const isClarification = computed(() => props.item.status === "clarification");
const selectedOption = computed(() => getSelectedClarificationOption(props.item, props.draft));
const selectedChoice = computed(() => props.draft[props.item.position]);
const lineAmount = computed(() =>
  isClarification.value
    ? getClarificationLineTotal(props.item, props.draft)
    : props.item.lineTotalKopecks,
);
const imageAlt = computed(() => props.item.supplierName ?? props.item.clientName);
const optionGroupName = computed(() => `clarification-${props.order.number}-${props.item.position}`);

const statusMeta: Record<ItemStatus, { label: string; color: UiColor }> = {
  matched: { label: "Подобрано", color: "success" },
  pending: { label: "Ожидает подбора", color: "warning" },
  not_offered: { label: "Не вошло в предложение", color: "neutral" },
  removed: { label: "Исключено вами", color: "neutral" },
  clarification: { label: "Нужно уточнить", color: "warning" },
};

const lineHint = computed(() => {
  if (isClarification.value) {
    if (selectedChoice.value === "remove") return "Не войдёт в счёт";
    if (selectedOption.value) {
      return `${props.item.quantity} ${props.item.unit} × ${formatKopecks(selectedOption.value.unitPriceKopecks)}`;
    }
    return "Выберите вариант";
  }
  if (props.item.status === "matched") {
    return `${props.item.quantity} ${props.item.unit} × ${formatKopecks(props.item.unitPriceKopecks)}`;
  }
  if (props.item.status === "removed") return "Исключено из заказа";
  if (props.item.status === "pending") return "Цена появится после подбора";
  return "Не входит в итог";
});
</script>

<template>
  <article
    class="order-item surface-card"
    :data-status="item.status"
    :aria-label="`Позиция ${item.position}: ${item.clientName}`"
  >
    <div class="order-item__left">
      <div class="order-item__thumb" :class="{ 'is-missing': failedImage }">
        <NuxtImg
          v-if="!failedImage"
          :src="item.imageUrl"
          :alt="imageAlt"
          width="164"
          height="164"
          format="webp"
          fit="contain"
          loading="lazy"
          @error="failedImage = true"
        />
        <UIcon v-else name="i-lucide-package-open" aria-hidden="true" />
      </div>

      <div class="order-item__amount">
        <div v-if="lineAmount !== null" class="line-total money">{{ formatKopecks(lineAmount) }}</div>
        <div v-else class="line-total line-total--empty" aria-label="Сумма не определена">—</div>
        <div class="line-calc">{{ lineHint }}</div>
      </div>

    </div>

    <div class="order-item__body">
      <div class="item-request">
        <div class="item-request__topline">
          <span class="item-kicker">Вы запросили</span>
          <UBadge
            class="order-item__status"
            :color="statusMeta[item.status].color"
            variant="soft"
            size="sm"
            :label="statusMeta[item.status].label"
          />
        </div>
        <div class="item-request__name-row">
          <h3 class="item-name">{{ item.clientName }}</h3>
          <span class="item-request__qty">
            <span class="money">{{ item.quantity }}</span> {{ item.unit }}
          </span>
        </div>
      </div>

      <div v-if="isClarification" class="item-offer item-offer--clarification">
        <fieldset class="clarification-options">
          <legend class="item-kicker">Предложено — выберите вариант</legend>
          <p v-if="item.clarificationQuestion" class="item-offer__question">
            {{ item.clarificationQuestion }}
          </p>

          <label
            v-for="option in item.clarificationOptions"
            :key="option.id"
            class="clarification-option"
            :class="{ 'is-selected': selectedChoice === option.id }"
            :data-option-id="option.id"
          >
            <input
              class="visually-hidden"
              type="radio"
              :name="optionGroupName"
              :value="option.id"
              :checked="selectedChoice === option.id"
              @change="emit('select', item.position, option.id)"
            >
            <span class="clarification-option__radio" aria-hidden="true" />
            <span class="clarification-option__copy">
              <span class="clarification-option__title">{{ option.title }}</span>
              <span v-if="option.supplierSku" class="clarification-option__sku mono">
                Артикул {{ option.supplierSku }}
              </span>
              <span v-if="option.shippingEta" class="clarification-option__eta">
                {{ option.shippingEta }}
              </span>
            </span>
            <span class="clarification-option__price">
              <strong class="money">{{ formatKopecks(option.unitPriceKopecks) }} / {{ item.unit }}</strong>
              <span>{{ formatKopecks(option.unitPriceKopecks * item.quantity) }} за {{ item.quantity }} {{ item.unit }}</span>
            </span>
          </label>

          <label
            class="clarification-option clarification-option--remove"
            :class="{ 'is-selected': selectedChoice === 'remove' }"
          >
            <input
              class="visually-hidden"
              type="radio"
              :name="optionGroupName"
              value="remove"
              :checked="selectedChoice === 'remove'"
              @change="emit('select', item.position, 'remove')"
            >
            <span class="clarification-option__radio" aria-hidden="true" />
            <span class="clarification-option__copy">
              <span class="clarification-option__title">Удалить позицию</span>
              <span class="clarification-option__eta">Не включать этот товар в счёт</span>
            </span>
          </label>
        </fieldset>
      </div>

      <div
        v-else-if="item.status === 'matched' || item.status === 'removed'"
        class="item-offer"
        :class="{ 'item-offer--removed': item.status === 'removed' }"
      >
        <span class="item-kicker">Предложено</span>
        <p class="item-name item-name--offer">{{ item.supplierName }}</p>
        <p v-if="item.unitPriceKopecks !== null" class="item-offer__unit-price">
          <span>Цена за единицу</span>
          <strong class="money">{{ formatKopecks(item.unitPriceKopecks) }} / {{ item.unit }}</strong>
        </p>
        <div class="item-offer__meta">
          <span v-if="item.supplierSku" class="mono">Артикул {{ item.supplierSku }}</span>
          <span v-if="item.shippingEta && item.status === 'matched'" class="eta">
            <UIcon name="i-lucide-truck" aria-hidden="true" />
            {{ item.shippingEta }}
          </span>
        </div>
      </div>

      <div v-else class="item-offer item-offer--waiting">
        <span class="item-kicker">Предложение поставщика</span>
        <p class="item-name item-name--offer">
          {{ item.status === "pending" ? "Ещё подбираем товар" : "Не вошло в предложение" }}
        </p>
        <p class="item-offer__waiting-text">
          {{
            item.status === "pending"
              ? "Сообщим, когда появится предложение. Сейчас от вас ничего не требуется. Позиция не включена в счёт и итог."
              : "Позиция не включена в счёт и итог."
          }}
        </p>
      </div>
    </div>
  </article>
</template>

<style scoped>
.order-item {
  display: grid;
  grid-template-columns: 158px minmax(0, 1fr);
  column-gap: 22px;
  align-items: start;
  padding: 21px 23px 21px 21px;
  border-radius: 20px;
  transition: border-color 160ms ease, box-shadow 160ms ease;
}

.order-item:hover {
  border-color: #d3e2f5;
}

.order-item[data-status="pending"] {
  border-color: var(--warning-line);
  border-style: dashed;
  background: #fffaf0;
  box-shadow: none;
}

.order-item[data-status="not_offered"],
.order-item[data-status="removed"] {
  border-color: #cbd8e8;
  border-style: dashed;
  background: #fbfcfe;
  box-shadow: none;
}

.order-item[data-status="clarification"] {
  border-color: #ebd29e;
  background: #fffdf8;
}

.order-item__left {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
  gap: 11px;
}

.order-item__thumb {
  display: grid;
  width: 132px;
  height: 132px;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 17px;
  background: #f5f9fe;
}

.order-item[data-status="pending"] .order-item__thumb {
  border-color: #f1dfbc;
  background: #fff4de;
}

.order-item__thumb :deep(img) {
  width: 100%;
  height: 100%;
  padding: 3px;
  object-fit: contain;
  mix-blend-mode: multiply;
}

.order-item__thumb :deep(svg) {
  width: 32px;
  height: 32px;
  color: var(--text-faint);
}

.order-item__amount {
  min-width: 0;
}

.line-total {
  color: var(--text-strong);
  font-size: 1.26rem;
  font-weight: 680;
  letter-spacing: -0.035em;
  line-height: 1.15;
}

.line-total--empty {
  color: var(--text-faint);
  font-size: 1.5rem;
  font-weight: 480;
}

.line-calc {
  margin-top: 5px;
  color: var(--text-muted);
  font-size: 0.69rem;
  line-height: 1.45;
}

.order-item__body {
  display: grid;
  min-width: 0;
  gap: 14px;
}

.item-request,
.item-offer {
  min-width: 0;
}

.item-kicker {
  display: block;
  color: var(--text-faint);
  font-size: 0.65rem;
  font-weight: 680;
  letter-spacing: 0.075em;
  line-height: 1.35;
  text-transform: uppercase;
}

.item-name {
  margin: 4px 0 0;
  color: var(--text-strong);
  font-size: 0.935rem;
  font-weight: 620;
  letter-spacing: -0.008em;
  line-height: 1.42;
  overflow-wrap: anywhere;
}

.item-name--offer {
  font-weight: 590;
}

.item-request__topline {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px 10px;
}

.item-request__name-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.item-request__name-row .item-name {
  min-width: 0;
  flex: 1 1 auto;
}

.item-request__qty {
  flex: 0 0 auto;
  margin: 5px 0 0;
  color: var(--text-muted);
  line-height: 1.35;
  font-size: 0.77rem;
  white-space: nowrap;
}

.order-item__status {
  flex: 0 0 auto;
}

.item-offer {
  padding: 12px 14px 13px;
  border: 1px solid #e5f0ff;
  border-radius: 13px;
  background: var(--brand-softer);
}

.item-offer--removed {
  border-color: var(--line);
  background: #ffffff;
}

.item-offer--waiting {
  padding: 2px 0 0;
  border-color: transparent;
  background: transparent;
}

.order-item[data-status="pending"] .item-offer--waiting {
  color: var(--warning);
}

.order-item[data-status="pending"] .item-offer--waiting .item-name {
  color: #7e4b11;
}

.order-item[data-status="clarification"] .item-offer--clarification {
  padding: 14px;
  border-color: #eedfbd;
  background: #fffcf5;
}

.clarification-options {
  display: grid;
  gap: 7px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.clarification-options legend {
  padding: 0;
}

.item-offer__question {
  margin: 3px 0 4px;
  color: #815410;
  font-size: 0.79rem;
  line-height: 1.45;
}

.clarification-option {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 9px;
  min-width: 0;
  padding: 10px 11px;
  border: 1px solid #e4e9f1;
  border-radius: 12px;
  color: var(--text-base);
  background: #fff;
  cursor: pointer;
  transition: border-color 130ms ease, background 130ms ease, box-shadow 130ms ease;
}

.clarification-option:hover {
  border-color: #b8cff0;
}

.clarification-option.is-selected {
  border-color: var(--brand);
  background: var(--brand-softer);
  box-shadow: inset 3px 0 0 var(--brand);
}

.clarification-option:has(input:focus-visible) {
  outline: 3px solid rgba(29, 122, 252, 0.4);
  outline-offset: 2px;
}

.clarification-option__radio {
  display: grid;
  width: 17px;
  height: 17px;
  flex: 0 0 auto;
  place-items: center;
  margin-top: 2px;
  border: 1.5px solid #c2d0e1;
  border-radius: 50%;
  background: #fff;
}

.clarification-option.is-selected .clarification-option__radio {
  border-color: var(--brand);
}

.clarification-option.is-selected .clarification-option__radio::after {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--brand);
  content: "";
}

.clarification-option__copy {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 2px;
}

.clarification-option__title {
  color: var(--text-strong);
  font-size: 0.82rem;
  font-weight: 620;
  line-height: 1.4;
}

.clarification-option__sku,
.clarification-option__eta {
  color: var(--text-faint);
  font-size: 0.67rem;
  line-height: 1.4;
}

.clarification-option__price {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  padding-left: 6px;
  text-align: right;
}

.clarification-option__price strong {
  color: var(--text-strong);
  font-size: 0.83rem;
  font-weight: 650;
  white-space: nowrap;
}

.clarification-option__price span {
  color: var(--text-faint);
  font-size: 0.64rem;
  line-height: 1.35;
  white-space: nowrap;
}

.clarification-option--remove .clarification-option__title {
  color: var(--text-muted);
}

.clarification-option--remove.is-selected {
  border-color: #dba6a1;
  background: var(--danger-soft);
  box-shadow: inset 3px 0 0 var(--danger);
}

.clarification-option--remove.is-selected .clarification-option__radio {
  border-color: var(--danger);
}

.clarification-option--remove.is-selected .clarification-option__radio::after {
  background: var(--danger);
}

.item-offer__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 10px;
  margin-top: 8px;
  color: var(--text-muted);
  font-size: 0.69rem;
  line-height: 1.35;
}

.item-offer__unit-price {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 8px;
  margin: 8px 0 0;
  color: var(--text-faint);
  font-size: 0.69rem;
  line-height: 1.4;
}

.item-offer__unit-price strong {
  color: var(--text-base);
  font-size: 0.76rem;
  font-weight: 640;
}

.item-offer__meta .mono {
  font-size: 0.65rem;
}

.eta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.eta :deep(svg) {
  width: 13px;
  height: 13px;
  flex: 0 0 auto;
  color: var(--brand-strong);
}

.item-offer__waiting-text {
  margin: 6px 0 0;
  color: var(--text-muted);
  font-size: 0.76rem;
  line-height: 1.42;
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

@media (max-width: 700px) {
  .order-item {
    grid-template-columns: 110px minmax(0, 1fr);
    column-gap: 15px;
    padding: 16px 16px 17px 15px;
  }

  .order-item__thumb {
    width: 98px;
    height: 98px;
    border-radius: 15px;
  }

  .line-total {
    font-size: 1.1rem;
  }

  .line-calc {
    font-size: 0.65rem;
  }
}

@media (max-width: 520px) {
  .order-item {
    grid-template-columns: 86px minmax(0, 1fr);
    column-gap: 12px;
    padding: 14px 13px 15px;
  }

  .order-item__thumb {
    width: 78px;
    height: 78px;
    border-radius: 13px;
  }

  .clarification-option {
    flex-wrap: wrap;
  }

  .clarification-option__price {
    width: 100%;
    flex-direction: row;
    align-items: baseline;
    justify-content: flex-end;
    padding-left: 26px;
  }
}

@media (max-width: 370px) {
  .order-item {
    grid-template-columns: 70px minmax(0, 1fr);
    column-gap: 10px;
  }

  .order-item__thumb {
    width: 66px;
    height: 66px;
  }
}
</style>
