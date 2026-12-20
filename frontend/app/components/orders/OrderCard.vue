<script setup lang="ts">
import type { OrderSummary } from "~/types/order";
import { formatOrderDate } from "~/utils/date";
import { formatKopecks } from "~/utils/money";
import { ORDER_STATE_META, getOrderDisplayState, getProcessedCountLabel } from "~/utils/workflow";

const props = defineProps<{ order: OrderSummary }>();
const failedImages = reactive(new Set<number>());

const state = computed(() => getOrderDisplayState(props.order));
const meta = computed(() => ORDER_STATE_META[state.value]);
const preview = computed(() => props.order.previewItems.slice(0, 5));
const processedCount = computed(() => getProcessedCountLabel(props.order));
</script>

<template>
  <article class="order-card" :data-state="state">
    <NuxtLink
      class="order-card__link"
      :to="`/orders/${encodeURIComponent(order.number)}`"
      :aria-label="`Открыть заявку № ${order.number}, статус «${meta.label}»`"
    >
      <span class="visually-hidden">Открыть заявку № {{ order.number }}</span>
    </NuxtLink>

    <header class="order-card__header">
      <div class="order-card__identity">
        <p class="order-card__number">№ {{ order.number }}</p>
        <time class="order-card__date" :datetime="order.createdAt">{{ formatOrderDate(order.createdAt) }}</time>
      </div>
      <OrderStatusBadge :order="order" />
    </header>

    <div class="order-card__photos" role="group" :aria-label="`Фотографии пяти товаров заявки № ${order.number}`">
      <span
        v-for="item in preview"
        :key="item.position"
        class="order-card__thumb"
        :class="{ 'is-missing': failedImages.has(item.position) }"
      >
        <NuxtImg
          v-if="!failedImages.has(item.position)"
          :src="item.imageUrl"
          :alt="item.clientName"
          width="72"
          height="72"
          sizes="72px"
          format="webp"
          fit="contain"
          loading="lazy"
          @error="failedImages.add(item.position)"
        />
        <UIcon v-else name="i-lucide-package-open" aria-hidden="true" />
      </span>
    </div>

    <footer class="order-card__footer">
      <div class="order-card__total">
        <span class="order-card__amount money">{{ formatKopecks(order.totalKopecks) }}</span>
        <span v-if="!order.totalIsFinal" class="order-card__provisional">предварительно</span>
      </div>
      <span class="order-card__count"><strong>{{ processedCount }}</strong> товаров обработано</span>
    </footer>

    <UIcon class="order-card__arrow" name="i-lucide-arrow-up-right" aria-hidden="true" />
  </article>
</template>

<style scoped>
.order-card {
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 17px;
  padding: 20px 21px 18px;
  border: 1px solid var(--line);
  border-radius: 23px;
  background: var(--surface);
  box-shadow: var(--shadow-card);
  transition: transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease;
}

.order-card:hover {
  border-color: #c5dbf8;
  box-shadow: var(--shadow-lift);
  transform: translateY(-2px);
}

.order-card:focus-within {
  border-color: #a8c9ff;
}

.order-card[data-state="cancelled"] {
  background: #fcfdff;
}

.order-card__link {
  position: absolute;
  z-index: 2;
  inset: 0;
  border-radius: inherit;
}

.order-card__link:focus-visible {
  outline: 3px solid rgba(29, 122, 252, 0.45);
  outline-offset: 3px;
}

.order-card__header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px 14px;
  padding-right: 22px;
}

.order-card__identity {
  min-width: 0;
}

.order-card__number {
  margin: 0;
  color: var(--text-strong);
  font-size: 1.08rem;
  font-weight: 680;
  letter-spacing: -0.025em;
  line-height: 1.25;
}

.order-card__date {
  display: block;
  margin-top: 5px;
  color: var(--text-faint);
  font-size: 0.74rem;
  line-height: 1.35;
}

.order-card__photos {
  display: grid;
  width: 100%;
  max-width: 344px;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}

.order-card__thumb {
  display: grid;
  min-width: 0;
  aspect-ratio: 1;
  place-items: center;
  overflow: hidden;
  border: 1px solid #e3edf9;
  border-radius: 12px;
  background: #f5f9fe;
}

.order-card__thumb :deep(img) {
  width: 100%;
  height: 100%;
  padding: 5px;
  object-fit: contain;
  mix-blend-mode: multiply;
}

.order-card__thumb :deep(svg) {
  width: 24px;
  height: 24px;
  color: var(--text-faint);
}

.order-card__thumb.is-missing {
  background: #f8fafc;
}

.order-card__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 5px 15px;
}

.order-card__total {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 7px;
}

.order-card__amount {
  color: var(--text-strong);
  font-size: 1.22rem;
  font-weight: 680;
  letter-spacing: -0.035em;
  line-height: 1.2;
}

.order-card__provisional {
  color: var(--warning);
  font-size: 0.67rem;
  font-weight: 570;
}

.order-card__count {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  color: var(--text-muted);
  font-size: 0.72rem;
}

.order-card__count strong {
  color: var(--text-base);
  font-size: 0.79rem;
  font-variant-numeric: tabular-nums;
  font-weight: 650;
}

.order-card__arrow {
  position: absolute;
  top: 20px;
  right: 18px;
  width: 17px;
  height: 17px;
  color: var(--text-faint);
  transition: color 140ms ease, transform 140ms ease;
}

.order-card:hover .order-card__arrow {
  color: var(--brand-strong);
  transform: translate(2px, -2px);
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

@media (max-width: 520px) {
  .order-card {
    gap: 15px;
    padding: 17px 17px 16px;
    border-radius: 20px;
  }

  .order-card__number {
    font-size: 1.02rem;
  }

  .order-card__arrow {
    top: 17px;
    right: 15px;
  }

  .order-card__header {
    padding-right: 19px;
  }
}
</style>
