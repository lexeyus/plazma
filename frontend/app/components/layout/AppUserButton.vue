<script setup lang="ts">
const { profile } = useProfile();
const toast = useToast();
const { pending: resetting, error: resetError, resetDemo } = useDemoReset();

const menuOpen = ref(false);
const resetConfirmOpen = ref(false);

const fullName = computed(() => profile.value?.name ?? "Учебный покупатель");
const initials = computed(() => {
  const words = fullName.value
    .replace(/[«»"]/g, "")
    .split(/\s+/)
    .filter((word) => word && !["ООО", "АО", "ОАО", "ЗАО"].includes(word.toUpperCase()));
  return words.slice(0, 2).map((word) => word[0]?.toUpperCase()).join("") || "УП";
});

function askReset(): void {
  menuOpen.value = false;
  resetError.value = "";
  resetConfirmOpen.value = true;
}

async function confirmReset(): Promise<void> {
  const ok = await resetDemo();
  if (ok) {
    resetConfirmOpen.value = false;
    toast.add({
      title: "Демо-данные сброшены",
      description: "Исходные 18 заявок снова доступны в кабинете.",
      color: "success",
    });
  }
}
</script>

<template>
  <UPopover v-model:open="menuOpen" :ui="{ content: 'w-80 max-w-[calc(100vw-24px)]' }">
    <UButton
      color="neutral"
      variant="ghost"
      class="h-auto max-w-full rounded-full p-1.5 pe-2 text-left max-sm:p-1.5"
      :aria-label="`Текущий пользователь: ${fullName}. Открыть профиль`"
    >
      <UAvatar :text="initials" size="md" color="primary" variant="soft" aria-hidden="true" />
      <span class="flex min-w-0 flex-col leading-tight max-sm:hidden" aria-hidden="true">
        <span class="text-xs font-medium text-dimmed">Текущий пользователь</span>
        <span class="mt-0.5 max-w-48 truncate text-sm font-semibold text-highlighted">{{ fullName }}</span>
      </span>
      <UIcon name="i-lucide-chevron-down" class="size-4 text-dimmed max-sm:hidden" aria-hidden="true" />
    </UButton>

    <template #content>
      <div class="p-5">
        <div class="flex items-center gap-3 border-b border-default pb-3.5">
          <UAvatar :text="initials" size="lg" color="primary" variant="soft" aria-hidden="true" />
          <div>
            <p class="m-0 text-xs font-medium text-dimmed">Учебный профиль</p>
            <p class="mt-0.5 mb-0 text-base leading-snug font-semibold text-highlighted">{{ fullName }}</p>
          </div>
        </div>
        <dl v-if="profile" class="mt-3 grid gap-2.5">
          <div class="flex items-baseline justify-between gap-4">
            <dt class="text-xs text-dimmed">Email</dt>
            <dd class="m-0 text-right text-sm font-medium wrap-anywhere text-default">{{ profile.email }}</dd>
          </div>
          <div class="flex items-baseline justify-between gap-4">
            <dt class="text-xs text-dimmed">ИНН</dt>
            <dd class="m-0 font-mono text-xs tabular-nums text-default">{{ profile.inn }}</dd>
          </div>
        </dl>
        <p class="mt-3.5 border-t border-default pt-3 text-xs leading-relaxed text-dimmed">
          Учебные реквизиты вымышлены и не относятся к реальной организации.
        </p>
        <div class="mt-3.5 border-t border-default pt-3">
          <UButton
            color="error"
            variant="ghost"
            size="sm"
            block
            icon="i-lucide-rotate-ccw"
            label="Сбросить демо-данные"
            class="justify-start"
            @click="askReset"
          />
        </div>
      </div>
    </template>
  </UPopover>

  <UModal
    v-model:open="resetConfirmOpen"
    title="Сбросить демо-данные?"
    description="Все изменения в этой демо-сессии будут потеряны."
    :dismissible="!resetting"
  >
    <template #body>
      <div class="grid gap-3">
        <p class="m-0 text-sm leading-relaxed text-muted">
          Все изменения, выбранные варианты и новые редакции счетов в этой демо-сессии будут потеряны. Исходные 18 заявок восстановятся.
        </p>
        <UAlert
          v-if="resetError"
          color="error"
          icon="i-lucide-circle-alert"
          :description="resetError"
          role="alert"
        />
      </div>
    </template>
    <template #footer>
      <UButton color="neutral" variant="ghost" label="Отмена" :disabled="resetting" @click="resetConfirmOpen = false" />
      <UButton color="error" icon="i-lucide-rotate-ccw" label="Сбросить" :loading="resetting" @click="confirmReset" />
    </template>
  </UModal>
</template>
