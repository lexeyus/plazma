<script setup lang="ts">
import type { OrderDisplayState } from "~/types/order";
import { ORDER_STATE_META } from "~/utils/workflow";

const props = defineProps<{ state: OrderDisplayState }>();
const meta = computed(() => ORDER_STATE_META[props.state]);
</script>

<template>
  <SourcingStatusSvg v-if="state === 'sourcing'" />
  <ShippedStatusSvg v-else-if="state === 'shipped'" />
  <UIcon v-else :name="meta.icon" aria-hidden="true" />
</template>
