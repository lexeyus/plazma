<script setup lang="ts">
import type { ClarificationChoiceValue, ClarificationDraft, Order } from "~/types/order";
import { groupOrderItems } from "~/utils/clarification";
import { pluralizeRu } from "~/utils/money";

const props = defineProps<{ order: Order; draft: ClarificationDraft }>();
const emit = defineEmits<{ select: [position: number, choice: ClarificationChoiceValue] }>();

const groups = computed(() => groupOrderItems(props.order));
const totalLabel = computed(() => pluralizeRu(props.order.totalCount, ["позиция", "позиции", "позиций"]));
</script>

<template>
  <section id="items" class="mt-8 scroll-mt-24" aria-labelledby="items-title">
    <header class="mb-4 flex items-end justify-between gap-4 max-sm:block">
      <div>
        <p class="m-0 text-xs font-bold tracking-wider text-dimmed uppercase">Состав заявки</p>
        <h2 id="items-title" class="mt-1 mb-0 text-2xl font-semibold tracking-tight text-highlighted">
          Товарные позиции
        </h2>
      </div>
      <p class="m-0 mb-0.5 text-sm text-muted max-sm:mt-2 max-sm:text-left">{{ order.totalCount }} {{ totalLabel }}</p>
    </header>

    <div v-if="groups.attention.length" class="mb-3.5" data-testid="attention-group">
      <h3 class="mt-0 mb-2.5 flex items-center gap-2 text-base font-semibold tracking-tight text-warning">
        <UIcon name="i-lucide-message-circle-question-mark" class="size-4.5 text-warning" aria-hidden="true" />
        Требуют уточнения
        <UBadge color="warning" variant="soft" size="sm" :label="String(groups.attention.length)" />
      </h3>
      <div class="grid gap-3">
        <OrderItemCard
          v-for="item in groups.attention"
          :key="item.position"
          :order="order"
          :item="item"
          :draft="draft"
          @select="(position, choice) => emit('select', position, choice)"
        />
      </div>
    </div>

    <div v-if="groups.included.length" class="grid gap-3" :class="{ 'mt-3': groups.attention.length }">
      <OrderItemCard
        v-for="item in groups.included"
        :key="item.position"
        :order="order"
        :item="item"
        :draft="draft"
        @select="(position, choice) => emit('select', position, choice)"
      />
    </div>

    <section
      v-if="groups.excluded.length"
      id="excluded-items"
      class="mt-7 scroll-mt-24 border-t border-default pt-6 outline-none"
      aria-labelledby="excluded-title"
      tabindex="-1"
    >
      <header class="flex items-start justify-between gap-3.5">
        <div>
          <p class="m-0 text-xs font-bold tracking-wider text-dimmed uppercase">Вне счёта</p>
          <h3 id="excluded-title" class="mt-1 mb-0 text-base font-semibold tracking-tight text-default">
            Товары, которые не вошли в счёт
          </h3>
        </div>
        <UBadge color="neutral" variant="soft" size="sm" :label="String(groups.excluded.length)" />
      </header>
      <p class="mt-1.5 mb-3 text-sm leading-relaxed text-dimmed">
        Эти позиции не включены в предложение и не учитываются в сумме.
      </p>
      <div class="grid gap-3">
        <OrderItemCard
          v-for="item in groups.excluded"
          :key="item.position"
          :order="order"
          :item="item"
          :draft="draft"
          @select="(position, choice) => emit('select', position, choice)"
        />
      </div>
    </section>
  </section>
</template>
