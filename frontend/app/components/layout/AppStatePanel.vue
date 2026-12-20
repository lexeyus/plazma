<script setup lang="ts">
defineProps<{
  icon: string;
  title: string;
  description?: string;
  loading?: boolean;
  role?: "alert" | "status";
}>();
</script>

<template>
  <UEmpty
    variant="outline"
    size="lg"
    :icon="icon"
    :title="title"
    :description="description"
    :loading="loading"
    :role="role"
    class="mt-6 max-w-2xl rounded-3xl"
  >
    <template v-if="$slots.actions" #actions>
      <slot name="actions" />
    </template>
  </UEmpty>
</template>
