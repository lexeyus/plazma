<script setup lang="ts">
import type { Order } from "~/types/order";
import { ORDER_STATE_META, getOrderDisplayState } from "~/utils/workflow";

const props = defineProps<{ order: Pick<Order, "workflowStatus" | "paymentStatus"> }>();
const state = computed(() => getOrderDisplayState(props.order));
const meta = computed(() => ORDER_STATE_META[state.value]);
</script>

<template>
  <UBadge
    :color="meta.tone"
    variant="soft"
    size="md"
    class="shrink-0 gap-2 py-1.5 ps-1.5 pe-2.5 text-xs leading-none whitespace-nowrap max-sm:gap-0 max-sm:px-2 max-sm:py-1 max-sm:text-[11px] max-sm:leading-4"
    :data-state="state"
    data-testid="status-badge"
  >
    <template #leading>
      <span
        class="grid size-7 flex-none place-items-center rounded-lg border border-current/15 bg-current/10 max-sm:hidden"
        aria-hidden="true"
      >
        <OrderStatusIcon :state="state" class="size-4" />
      </span>
    </template>
    <span>{{ meta.label }}</span>
  </UBadge>
</template>
