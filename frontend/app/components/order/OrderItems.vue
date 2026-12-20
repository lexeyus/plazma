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
  <section id="items" class="items-section" aria-labelledby="items-title">
    <header class="items-heading">
      <div>
        <p class="eyebrow">Состав заявки</p>
        <h2 id="items-title" class="items-title">Товарные позиции</h2>
      </div>
      <p class="items-count">{{ order.totalCount }} {{ totalLabel }}</p>
    </header>

    <div v-if="groups.attention.length" class="items-group items-group--attention">
      <h3 class="group-title group-title--attention">
        <UIcon name="i-lucide-message-circle-question-mark" aria-hidden="true" />
        Требуют уточнения
        <span class="group-title__count">{{ groups.attention.length }}</span>
      </h3>
      <div class="items-list">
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

    <div v-if="groups.included.length" class="items-list" :class="{ 'items-list--after-group': groups.attention.length }">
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
      class="items-group items-group--excluded"
      aria-labelledby="excluded-title"
      tabindex="-1"
    >
      <header class="excluded-heading">
        <div>
          <p class="eyebrow">Вне счёта</p>
          <h3 id="excluded-title" class="group-title">Товары, которые не вошли в счёт</h3>
        </div>
        <span class="excluded-heading__count">{{ groups.excluded.length }}</span>
      </header>
      <p class="excluded-heading__hint">
        Эти позиции не включены в предложение и не учитываются в сумме.
      </p>
      <div class="items-list">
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

<style scoped>
.items-section {
  margin-top: 32px;
  scroll-margin-top: 90px;
}

.items-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 15px;
}

.items-title {
  margin: 4px 0 0;
  color: var(--text-strong);
  font-size: 1.45rem;
  font-weight: 650;
  letter-spacing: -0.028em;
  line-height: 1.25;
}

.items-count {
  margin: 0 0 2px;
  color: var(--text-muted);
  font-size: 0.8rem;
  line-height: 1.4;
  text-align: right;
}

.items-list {
  display: grid;
  gap: 12px;
}

.items-list--after-group {
  margin-top: 12px;
}

.items-group {
  margin-bottom: 14px;
}

.group-title {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0;
  color: var(--text-base);
  font-size: 0.99rem;
  font-weight: 650;
  letter-spacing: -0.012em;
}

.group-title--attention {
  margin-bottom: 10px;
  color: #7c4f0b;
}

.group-title--attention :deep(svg) {
  width: 18px;
  height: 18px;
  color: var(--warning);
}

.group-title__count,
.excluded-heading__count {
  display: inline-grid;
  min-width: 23px;
  height: 23px;
  place-items: center;
  padding: 0 6px;
  border-radius: 999px;
  color: var(--warning);
  background: var(--warning-soft);
  font-family: var(--font-mono);
  font-size: 0.66rem;
  font-weight: 600;
}

.items-group--excluded {
  margin-top: 28px;
  margin-bottom: 0;
  padding-top: 23px;
  border-top: 1px solid var(--line);
  scroll-margin-top: 92px;
}

.items-group--excluded:focus {
  outline: none;
}

.excluded-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.excluded-heading .group-title {
  margin-top: 4px;
}

.excluded-heading__count {
  flex: 0 0 auto;
  color: var(--text-muted);
  background: #edf2f8;
}

.excluded-heading__hint {
  margin: 6px 0 12px;
  color: var(--text-faint);
  font-size: 0.78rem;
  line-height: 1.45;
}

@media (max-width: 650px) {
  .items-section {
    margin-top: 25px;
  }

  .items-heading {
    display: block;
    margin-bottom: 13px;
  }

  .items-count {
    margin-top: 7px;
    max-width: none;
    text-align: left;
  }

  .items-title {
    font-size: 1.3rem;
  }

  .items-group--excluded {
    margin-top: 22px;
    scroll-margin-top: 84px;
  }
}
</style>
