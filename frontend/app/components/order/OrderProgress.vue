<script setup lang="ts">
import type { ClarificationDraft, Order, UiColor } from "~/types/order";
import { canConfirmClarification, getClarificationItems, getClarificationProgress } from "~/utils/clarification";
import { getHeroContent, getOrderDisplayState, getTimeline } from "~/utils/workflow";

const props = defineProps<{
  order: Order;
  draft: ClarificationDraft;
  confirming: boolean;
  confirmError?: string;
}>();
const emit = defineEmits<{ confirm: [] }>();

const timeline = computed(() => getTimeline(props.order));
const hero = computed(() => getHeroContent(props.order));
const displayState = computed(() => getOrderDisplayState(props.order));
const clarificationItems = computed(() => getClarificationItems(props.order));
const clarificationProgress = computed(() => getClarificationProgress(props.order, props.draft));
const confirmationReady = computed(() => canConfirmClarification(props.order, props.draft));
const tooltipText = computed(() => {
  const { remaining } = clarificationProgress.value;
  if (remaining <= 0) return "";
  return `Выберите вариант или «Удалить» для оставшихся позиций: ${remaining}`;
});
const processedPercent = computed(() =>
  props.order.totalCount ? Math.round((props.order.matchedCount / props.order.totalCount) * 100) : 0,
);

const heroToneClass: Record<UiColor, string> = {
  primary: "from-primary/10 via-default to-default",
  secondary: "from-secondary/10 via-default to-default",
  success: "from-success/10 via-default to-default",
  info: "from-info/10 via-default to-default",
  warning: "from-warning/10 via-default to-default",
  error: "from-error/10 via-default to-default",
  neutral: "from-elevated via-default to-default",
};
</script>

<template>
  <UCard
    data-testid="order-progress"
    :data-tone="hero.tone"
    :class="[heroToneClass[hero.tone], 'mt-5 overflow-hidden bg-linear-to-br']"
    :ui="{ body: 'p-6 max-sm:p-4' }"
  >
    <header class="flex flex-wrap items-baseline gap-x-3.5 gap-y-2">
      <h2 id="process-title" class="m-0 text-2xl font-semibold tracking-tight text-highlighted">Ход обработки</h2>
      <span
        v-if="order.offerRevision > 0"
        class="text-xs font-medium text-dimmed"
        data-testid="progress-revision"
      >
        Изменено вами · редакция {{ order.offerRevision }}
      </span>
    </header>

    <div class="mt-5 grid grid-cols-[minmax(0,1fr)_186px] items-center gap-7 max-lg:grid-cols-1 max-lg:gap-4">
      <div
        v-if="order.workflowStatus === 'cancelled'"
        class="flex items-center gap-2.5 rounded-2xl border border-dashed border-default p-4 text-sm text-muted"
      >
        <UIcon name="i-lucide-circle-slash" class="size-4.5" aria-hidden="true" />
        <span>Заявка отменена — обработка остановлена, активных этапов нет.</span>
      </div>
      <ol
        v-else
        class="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(88px,1fr))] gap-0 p-0 max-md:grid-cols-1"
        aria-label="Этапы обработки заявки"
      >
        <li
          v-for="(step, index) in timeline"
          :key="step.key"
          class="relative flex min-w-0 flex-col items-start pe-2 max-md:grid max-md:grid-cols-[29px_minmax(0,1fr)] max-md:items-start max-md:gap-x-3 max-md:pb-4 max-md:pe-0 max-md:last:pb-0"
          :data-state="step.state"
          :data-warning="step.key === 'clarification'"
          :aria-current="step.state === 'current' ? 'step' : undefined"
          data-testid="timeline-step"
        >
          <span
            v-if="index < timeline.length - 1"
            class="absolute top-3.5 left-7 h-0.5 w-[calc(100%-28px)] max-md:top-7 max-md:left-3.5 max-md:h-[calc(100%-28px)] max-md:w-0.5"
            :class="step.state === 'done' ? 'bg-primary/30' : 'bg-elevated'"
            aria-hidden="true"
          />
          <span
            class="relative z-1 grid size-7.5 place-items-center rounded-full border-2 bg-default font-mono text-xs font-semibold"
            :class="[
              step.state === 'done'
                ? 'border-primary bg-primary text-inverted'
                : step.state === 'current'
                  ? step.key === 'clarification'
                    ? 'border-warning text-warning ring-4 ring-warning/10'
                    : 'border-primary text-primary ring-4 ring-primary/10'
                  : 'border-default text-dimmed',
            ]"
            aria-hidden="true"
          >
            <UIcon v-if="step.state === 'done'" name="i-lucide-check" class="size-3.5" />
            <OrderStatusIcon v-else-if="step.state === 'current'" :state="step.key" class="size-3.5" />
            <template v-else>{{ index + 1 }}</template>
          </span>
          <span
            class="mt-2 block text-sm leading-snug font-medium text-balance text-muted max-md:mt-0.5"
            :class="[
              step.state === 'done' ? 'text-default' : '',
              step.state === 'current' ? (step.key === 'clarification' ? 'font-semibold text-warning' : 'font-semibold text-primary') : '',
            ]"
            data-testid="timeline-label"
          >
            {{ step.label }}
          </span>
        </li>
      </ol>

      <aside
        class="min-w-0 rounded-2xl border border-default bg-default/80 p-4 shadow-xs max-lg:grid max-lg:grid-cols-[auto_minmax(0,1fr)] max-lg:items-baseline max-lg:gap-x-3"
        aria-label="Обработано позиций"
      >
        <div class="text-2xl leading-none font-semibold tracking-tight whitespace-nowrap text-highlighted tabular-nums" data-testid="progress-value">
          {{ order.matchedCount }}<span class="text-base font-medium tracking-normal text-dimmed"> / {{ order.totalCount }}</span>
        </div>
        <p class="mt-2 mb-3 text-xs leading-snug text-muted max-lg:m-0" data-testid="progress-label">позиций обработано</p>
        <UProgress
          :model-value="processedPercent"
          :color="hero.tone"
          size="sm"
          aria-label="Доля обработанных позиций"
          class="max-lg:col-span-2 max-lg:mt-2"
        />
      </aside>
    </div>

    <UAlert
      :color="hero.tone"
      variant="subtle"
      orientation="horizontal"
      class="mt-5 items-start max-sm:flex-wrap"
      data-testid="next-step"
      :ui="{ wrapper: 'min-w-0 flex-1', description: 'text-sm', actions: clarificationItems.length ? 'self-center max-sm:w-full max-sm:basis-full max-sm:self-stretch' : 'hidden' }"
    >
      <template #leading>
        <span
          class="grid size-7 flex-none place-items-center rounded-lg bg-default/70"
          :data-state="displayState"
          data-testid="next-step-icon"
          aria-hidden="true"
        >
          <OrderStatusIcon :state="displayState" class="size-4.5" />
        </span>
      </template>

      <template #title>
        <p class="m-0 text-xs font-bold tracking-wider text-dimmed uppercase">Что дальше</p>
      </template>

      <template #description>
        <p class="m-0 text-sm leading-relaxed text-default">{{ hero.next }}</p>

        <ul
          v-if="clarificationItems.length"
          class="mt-2.5 grid list-none gap-1 p-0 text-sm leading-relaxed text-muted"
          data-testid="clarification-questions"
        >
          <li v-for="item in clarificationItems" :key="item.position">
            <strong class="font-semibold text-default">{{ item.clientName }}</strong>
            <span v-if="item.clarificationQuestion"> — {{ item.clarificationQuestion }}</span>
          </li>
        </ul>

        <UAlert
          v-if="confirmError"
          color="error"
          :description="confirmError"
          icon="i-lucide-circle-alert"
          role="alert"
          class="mt-2.5"
        />
      </template>

      <template #actions>
        <div v-if="clarificationItems.length" class="inline-flex self-center max-sm:w-full max-sm:self-stretch">
          <UTooltip :text="tooltipText" :disabled="confirmationReady">
            <span class="inline-flex max-sm:w-full" data-testid="confirm-trigger">
              <UButton
                :color="confirmationReady ? 'primary' : 'neutral'"
                :variant="confirmationReady ? 'solid' : 'soft'"
                size="lg"
                icon="i-lucide-check"
                label="Подтвердить"
                :loading="confirming"
                :disabled="!confirmationReady || confirming"
                class="max-sm:w-full max-sm:justify-center"
                @click="emit('confirm')"
              />
            </span>
          </UTooltip>
        </div>
      </template>
    </UAlert>
  </UCard>
</template>