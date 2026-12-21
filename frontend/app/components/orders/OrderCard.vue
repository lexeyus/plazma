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
  <UCard
    data-testid="order-card"
    :data-state="state"
    :ui="{ body: 'flex flex-col gap-4 p-5 max-sm:gap-3.5 max-sm:p-4' }"
    class="group relative min-w-0 transition duration-150 hover:-translate-y-0.5 hover:shadow-md hover:ring-primary/30 focus-within:ring-primary/40 motion-reduce:hover:translate-y-0"
  >
    <NuxtLink
      class="absolute inset-0 z-2 rounded-[inherit] outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary/50"
      :to="`/orders/${encodeURIComponent(order.number)}`"
      :aria-label="`Открыть заявку № ${order.number}, статус «${meta.label}»`"
    />

    <header class="flex flex-nowrap items-start justify-between gap-x-3.5 pe-6 max-sm:gap-x-2 max-sm:pe-0">
      <div class="min-w-0 shrink-0">
        <p class="m-0 text-lg font-bold tracking-tight text-highlighted max-sm:text-base" data-testid="order-card-number">№ {{ order.number }}</p>
        <time class="mt-1 block text-xs leading-snug text-dimmed" :datetime="order.createdAt">
          {{ formatOrderDate(order.createdAt) }}
        </time>
      </div>
      <OrderStatusBadge :order="order" />
    </header>

    <div
      class="grid w-full max-w-[344px] grid-cols-5 gap-1.5"
      role="group"
      :aria-label="`Фотографии пяти товаров заявки № ${order.number}`"
    >
      <span
        v-for="item in preview"
        :key="item.position"
        class="grid aspect-square min-w-0 place-items-center overflow-hidden rounded-xl border border-default bg-elevated/50"
        :class="failedImages.has(item.position) ? 'bg-muted' : ''"
        data-testid="order-card-thumb"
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
          class="size-full object-contain p-1.5 mix-blend-multiply"
          @error="failedImages.add(item.position)"
        />
        <UIcon v-else name="i-lucide-package-open" class="size-6 text-dimmed" aria-hidden="true" />
      </span>
    </div>

    <footer class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
      <div class="flex flex-wrap items-baseline gap-2">
        <span class="text-xl font-bold tracking-tight whitespace-nowrap text-highlighted" data-testid="order-card-amount">
          {{ formatKopecks(order.totalKopecks) }}
        </span>
        <span v-if="!order.totalIsFinal" class="text-xs font-medium text-warning">предварительно</span>
      </div>
      <span class="inline-flex items-baseline gap-1 text-xs text-muted" data-testid="order-card-count">
        <strong class="text-sm font-semibold tabular-nums text-default">{{ processedCount }}</strong>
        товаров обработано
      </span>
    </footer>

    <UIcon
      class="pointer-events-none absolute top-5 end-4 size-5 text-dimmed transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary max-sm:hidden"
      name="i-lucide-arrow-up-right"
      aria-hidden="true"
      data-testid="order-card-arrow"
    />
  </UCard>
</template>
