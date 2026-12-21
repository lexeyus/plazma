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

const statusSurface: Record<ItemStatus, string> = {
  matched: "",
  pending: "border border-dashed border-warning/50 bg-warning/5 shadow-none ring-0",
  not_offered: "border border-dashed border-accented bg-muted/30 shadow-none ring-0",
  removed: "border border-dashed border-accented bg-muted/30 shadow-none ring-0",
  clarification: "border border-warning/35 bg-warning/5 shadow-none ring-0",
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
  <UCard
    data-testid="order-item"
    :data-status="item.status"
    :aria-label="`Позиция ${item.position}: ${item.clientName}`"
    :class="[statusSurface[item.status], 'group min-w-0 transition-shadow hover:shadow-md hover:ring-primary/30']"
    :ui="{ body: 'grid grid-cols-[158px_minmax(0,1fr)] items-start gap-x-5 gap-y-3 p-5 max-md:grid-cols-[110px_minmax(0,1fr)] max-md:gap-x-4 max-md:p-4 max-sm:grid-cols-[86px_minmax(0,1fr)] max-sm:gap-x-3 max-sm:px-3.5 max-sm:py-4' }"
  >
    <div class="flex min-w-0 flex-col items-start gap-3 max-sm:contents">
      <div
        class="grid size-[132px] flex-none place-items-center overflow-hidden rounded-2xl border border-default bg-elevated/50 max-md:size-[98px] max-sm:size-[78px] max-[370px]:size-[66px] group-data-[status=pending]:border-warning/40 group-data-[status=pending]:bg-warning/10 max-sm:col-start-1 max-sm:row-start-1 max-sm:row-span-2 max-sm:self-start"
        :class="failedImage ? 'bg-muted' : ''"
        data-testid="item-thumb"
      >
        <NuxtImg
          v-if="!failedImage"
          :src="item.imageUrl"
          :alt="imageAlt"
          width="164"
          height="164"
          format="webp"
          fit="contain"
          loading="lazy"
          class="size-full object-contain p-1 mix-blend-multiply"
          @error="failedImage = true"
        />
        <UIcon v-else name="i-lucide-package-open" class="size-8 text-dimmed" aria-hidden="true" />
      </div>

      <div class="min-w-0 max-sm:col-start-2 max-sm:row-start-2 max-sm:self-start max-sm:text-right" data-testid="item-amount">
        <div
          v-if="lineAmount !== null"
          class="text-xl leading-tight font-bold tracking-tight whitespace-nowrap text-highlighted"
          data-testid="item-line-total"
        >
          {{ formatKopecks(lineAmount) }}
        </div>
        <div v-else class="text-2xl leading-tight font-normal text-dimmed" aria-label="Сумма не определена" data-testid="item-line-total">—</div>
        <div class="mt-1.5 text-xs leading-snug text-muted">{{ lineHint }}</div>
      </div>
    </div>

    <div class="grid min-w-0 gap-3.5 max-sm:contents">
      <div class="min-w-0 max-sm:contents">
        <div class="flex flex-wrap items-start justify-between gap-x-2.5 gap-y-1.5 max-sm:contents" data-testid="item-request-topline">
          <span class="block text-xs leading-snug font-bold tracking-wider text-dimmed uppercase max-sm:col-span-2 max-sm:row-start-3 max-sm:mt-0.5" data-testid="item-request-kicker">Вы запросили</span>
          <UBadge
            :color="statusMeta[item.status].color"
            variant="soft"
            size="sm"
            :label="statusMeta[item.status].label"
            class="shrink-0 max-sm:col-start-2 max-sm:row-start-1 max-sm:justify-self-end max-sm:self-start"
            data-testid="item-status"
          />
        </div>
        <div class="mt-1 flex items-start gap-3 max-sm:col-span-2 max-sm:row-start-4 max-sm:mt-0" data-testid="item-request-name-row">
          <h3 class="m-0 min-w-0 flex-1 text-base leading-snug font-semibold tracking-tight wrap-anywhere text-highlighted" data-testid="item-name">
            {{ item.clientName }}
          </h3>
          <span class="shrink-0 pt-1 text-xs leading-snug whitespace-nowrap text-muted" data-testid="item-qty">
            <span class="tabular-nums">{{ item.quantity }}</span> {{ item.unit }}
          </span>
        </div>
      </div>

      <div v-if="isClarification" class="min-w-0 rounded-2xl border border-warning/30 bg-warning/5 p-3.5 max-sm:col-span-2">
        <fieldset class="m-0 grid min-w-0 gap-2 border-0 p-0">
          <legend class="p-0 text-xs leading-snug font-bold tracking-wider text-dimmed uppercase">
            Предложено — выберите вариант
          </legend>
          <p v-if="item.clarificationQuestion" class="mt-0.5 mb-0 text-sm leading-relaxed text-warning">
            {{ item.clarificationQuestion }}
          </p>

          <label
            v-for="option in item.clarificationOptions"
            :key="option.id"
            class="relative flex min-w-0 cursor-pointer flex-wrap items-start gap-2.5 rounded-xl border p-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary/40"
            :class="selectedChoice === option.id ? 'border-primary bg-primary/5' : 'border-default bg-default hover:border-primary/40'"
            :data-option-id="option.id"
            data-testid="clarification-option"
          >
            <input
              class="sr-only"
              type="radio"
              :name="optionGroupName"
              :value="option.id"
              :checked="selectedChoice === option.id"
              @change="emit('select', item.position, option.id)"
            >
            <span
              class="mt-0.5 grid size-4 flex-none place-items-center rounded-full border bg-default"
              :class="selectedChoice === option.id ? 'border-primary' : 'border-accented'"
              aria-hidden="true"
            >
              <span v-if="selectedChoice === option.id" class="size-2 rounded-full bg-primary" />
            </span>
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="text-sm leading-snug font-semibold text-highlighted">{{ option.title }}</span>
              <span v-if="option.supplierSku" class="font-mono text-xs leading-snug text-dimmed">Артикул {{ option.supplierSku }}</span>
              <span v-if="option.shippingEta" class="text-xs leading-snug text-dimmed">{{ option.shippingEta }}</span>
            </span>
            <span class="flex flex-none flex-col items-end gap-0.5 pl-1.5 text-right max-sm:w-full max-sm:flex-row max-sm:items-baseline max-sm:justify-end max-sm:pl-7">
              <strong class="text-sm leading-snug font-semibold whitespace-nowrap text-highlighted">
                {{ formatKopecks(option.unitPriceKopecks) }} / {{ item.unit }}
              </strong>
              <span class="text-xs leading-snug whitespace-nowrap text-dimmed">
                {{ formatKopecks(option.unitPriceKopecks * item.quantity) }} за {{ item.quantity }} {{ item.unit }}
              </span>
            </span>
          </label>

          <label
            class="relative flex min-w-0 cursor-pointer flex-wrap items-start gap-2.5 rounded-xl border p-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary/40"
            :class="selectedChoice === 'remove' ? 'border-error/50 bg-error/5' : 'border-default bg-default hover:border-error/30'"
            data-testid="clarification-remove"
          >
            <input
              class="sr-only"
              type="radio"
              :name="optionGroupName"
              value="remove"
              :checked="selectedChoice === 'remove'"
              @change="emit('select', item.position, 'remove')"
            >
            <span
              class="mt-0.5 grid size-4 flex-none place-items-center rounded-full border bg-default"
              :class="selectedChoice === 'remove' ? 'border-error' : 'border-accented'"
              aria-hidden="true"
            >
              <span v-if="selectedChoice === 'remove'" class="size-2 rounded-full bg-error" />
            </span>
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="text-sm leading-snug font-semibold text-muted">Удалить позицию</span>
              <span class="text-xs leading-snug text-dimmed">Не включать этот товар в счёт</span>
            </span>
          </label>
        </fieldset>
      </div>

      <div
        v-else-if="item.status === 'matched'"
        class="min-w-0 rounded-2xl border border-primary/20 bg-primary/5 p-3.5 max-sm:col-span-2"
      >
        <span class="block text-xs leading-snug font-bold tracking-wider text-dimmed uppercase">Предложено</span>
        <p class="mt-1 mb-0 text-base leading-snug font-medium tracking-tight wrap-anywhere text-highlighted">
          {{ item.supplierName }}
        </p>
        <p
          v-if="item.unitPriceKopecks !== null"
          class="mt-2 mb-0 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs leading-snug text-dimmed"
          data-testid="item-unit-price"
        >
          <span>Цена за единицу</span>
          <strong class="text-sm font-semibold text-default">{{ formatKopecks(item.unitPriceKopecks) }} / {{ item.unit }}</strong>
        </p>
        <div class="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs leading-snug text-muted">
          <span v-if="item.supplierSku" class="font-mono text-xs">Артикул {{ item.supplierSku }}</span>
          <span v-if="item.shippingEta" class="inline-flex items-center gap-1">
            <UIcon name="i-lucide-truck" class="size-3.5 flex-none text-primary" aria-hidden="true" />
            {{ item.shippingEta }}
          </span>
        </div>
      </div>

      <div
        v-else-if="item.status === 'removed'"
        class="min-w-0 rounded-2xl border border-dashed border-default bg-muted/30 px-3.5 py-3 max-sm:col-span-2"
        data-testid="removed-item-note"
      >
        <p class="m-0 flex items-start gap-2 text-sm leading-relaxed text-muted">
          <UIcon name="i-lucide-trash-2" class="mt-0.5 size-4 flex-none text-dimmed" aria-hidden="true" />
          <span>Вы исключили этот товар из заказа — он не войдёт в счёт.</span>
        </p>
      </div>

      <div v-else class="min-w-0 max-sm:col-span-2">
        <span class="block text-xs leading-snug font-bold tracking-wider text-dimmed uppercase">Предложение поставщика</span>
        <p
          class="mt-1 mb-0 text-base leading-snug font-medium tracking-tight wrap-anywhere text-highlighted"
          :class="item.status === 'pending' ? 'text-warning' : ''"
        >
          {{ item.status === "pending" ? "Ещё подбираем товар" : "Не вошло в предложение" }}
        </p>
        <p class="mt-1.5 mb-0 text-sm leading-relaxed text-muted">
          {{
            item.status === "pending"
              ? "Сообщим, когда появится предложение. Сейчас от вас ничего не требуется. Позиция не включена в счёт и итог."
              : "Позиция не включена в счёт и итог."
          }}
        </p>
      </div>
    </div>
  </UCard>
</template>
