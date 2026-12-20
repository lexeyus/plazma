<script setup lang="ts">
import type { Order } from "~/types/order";
import { ORDER_STATE_META, getOrderDisplayState } from "~/utils/workflow";

const props = defineProps<{ order: Pick<Order, "workflowStatus" | "paymentStatus"> }>();
const state = computed(() => getOrderDisplayState(props.order));
const meta = computed(() => ORDER_STATE_META[state.value]);
</script>

<template>
  <span class="status-badge" :data-tone="meta.tone" :data-state="state">
    <span class="status-badge__glyph" aria-hidden="true">
      <OrderStatusIcon :state="state" />
    </span>
    <span class="status-badge__label">{{ meta.label }}</span>
  </span>
</template>

<style scoped>
.status-badge {
  --badge-tone: var(--text-muted);
  --badge-bg: #f1f4f9;
  --badge-line: #dce5f0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--badge-tone);
  font-size: 0.8rem;
  font-weight: 660;
  line-height: 1.25;
}

.status-badge[data-tone="primary"] { --badge-tone: var(--brand-strong); --badge-bg: var(--brand-soft); --badge-line: #cee3ff; }
.status-badge[data-tone="info"] { --badge-tone: #176a93; --badge-bg: #e9f7fc; --badge-line: #c6e5f1; }
.status-badge[data-tone="success"] { --badge-tone: var(--success); --badge-bg: var(--success-soft); --badge-line: #bfe8d8; }
.status-badge[data-tone="warning"] { --badge-tone: var(--warning); --badge-bg: var(--warning-soft); --badge-line: var(--warning-line); }
.status-badge[data-tone="error"] { --badge-tone: var(--danger); --badge-bg: var(--danger-soft); --badge-line: #f3c9c4; }
.status-badge[data-tone="neutral"] { --badge-tone: var(--text-muted); --badge-bg: #f1f4f9; --badge-line: #dce5f0; }

.status-badge__glyph {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid var(--badge-line);
  border-radius: 11px;
  background: var(--badge-bg);
}

.status-badge__glyph :deep(svg) {
  width: 21px;
  height: 21px;
}

.status-badge__label {
  overflow-wrap: anywhere;
}
</style>
