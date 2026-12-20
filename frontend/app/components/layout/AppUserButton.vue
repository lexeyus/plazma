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
  <UPopover v-model:open="menuOpen" :ui="{ content: 'w-80 max-w-[calc(100vw-24px)] p-0' }">
    <button
      type="button"
      class="user-button"
      :aria-label="`Текущий пользователь: ${fullName}. Открыть профиль`"
    >
      <span class="user-avatar" aria-hidden="true">{{ initials }}</span>
      <span class="user-copy" aria-hidden="true">
        <span class="user-copy__kicker">Текущий пользователь</span>
        <span class="user-copy__name">{{ fullName }}</span>
      </span>
      <UIcon name="i-lucide-chevron-down" class="user-chevron" aria-hidden="true" />
    </button>

    <template #content>
      <div class="user-card">
        <div class="user-card__head">
          <span class="user-card__avatar" aria-hidden="true">{{ initials }}</span>
          <div>
            <p class="user-card__kicker">Учебный профиль</p>
            <p class="user-card__name">{{ fullName }}</p>
          </div>
        </div>
        <dl v-if="profile" class="user-card__data">
          <div>
            <dt>Email</dt>
            <dd>{{ profile.email }}</dd>
          </div>
          <div>
            <dt>ИНН</dt>
            <dd class="mono">{{ profile.inn }}</dd>
          </div>
        </dl>
        <p class="user-card__note">
          Учебные реквизиты вымышлены и не относятся к реальной организации.
        </p>
        <div class="user-card__actions">
          <button type="button" class="reset-demo-button" @click="askReset">
            <UIcon name="i-lucide-rotate-ccw" aria-hidden="true" />
            <span>Сбросить демо-данные</span>
          </button>
        </div>
      </div>
    </template>
  </UPopover>

  <UModal
    v-model:open="resetConfirmOpen"
    title="Сбросить демо-данные?"
    description="Все изменения в этой демо-сессии будут потеряны."
    :dismissible="!resetting"
    :ui="{ content: 'sm:max-w-[480px]' }"
  >
    <template #body>
      <div class="reset-confirm">
        <p>
          Все изменения, выбранные варианты и новые редакции счетов в этой демо-сессии будут потеряны. Исходные 18 заявок восстановятся.
        </p>
        <UAlert
          v-if="resetError"
          color="error"
          variant="subtle"
          icon="i-lucide-circle-alert"
          :description="resetError"
          role="alert"
        />
      </div>
    </template>
    <template #footer>
      <div class="reset-confirm__footer">
        <UButton color="neutral" variant="ghost" label="Отмена" :disabled="resetting" @click="resetConfirmOpen = false" />
        <UButton color="error" icon="i-lucide-rotate-ccw" label="Сбросить" :loading="resetting" @click="confirmReset" />
      </div>
    </template>
  </UModal>
</template>

<style scoped>
.user-button {
  display: inline-flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
  padding: 4px 5px 4px 4px;
  border: 1px solid transparent;
  border-radius: 999px;
  color: var(--text-base);
  background: transparent;
  font: inherit;
  text-align: left;
  transition: background 140ms ease, border-color 140ms ease;
}

.user-button:hover {
  border-color: var(--line);
  background: #fff;
}

.user-button:focus-visible {
  background: #fff;
}

.user-avatar,
.user-card__avatar {
  display: grid;
  width: 40px;
  height: 40px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid #c8ddff;
  border-radius: 50%;
  color: var(--brand-strong);
  background: linear-gradient(145deg, #f3f8ff, #dfeeff);
  font-size: 0.72rem;
  font-weight: 720;
  letter-spacing: 0.015em;
}

.user-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  line-height: 1.2;
}

.user-copy__kicker,
.user-card__kicker {
  color: var(--text-faint);
  font-size: 0.65rem;
  font-weight: 600;
}

.user-copy__name {
  max-width: 196px;
  margin-top: 3px;
  overflow: hidden;
  color: var(--text-strong);
  font-size: 0.79rem;
  font-weight: 640;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-chevron {
  width: 16px;
  height: 16px;
  flex: 0 0 auto;
  color: var(--text-faint);
}

.user-card {
  padding: 18px;
}

.user-card__head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line-soft);
}

.user-card__avatar {
  width: 46px;
  height: 46px;
  font-size: 0.82rem;
}

.user-card__name {
  margin: 3px 0 0;
  color: var(--text-strong);
  font-size: 0.93rem;
  font-weight: 660;
  line-height: 1.35;
}

.user-card__data {
  display: grid;
  gap: 10px;
  margin: 13px 0 0;
}

.user-card__data div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 14px;
}

.user-card__data dt {
  color: var(--text-faint);
  font-size: 0.72rem;
}

.user-card__data dd {
  margin: 0;
  color: var(--text-base);
  font-size: 0.78rem;
  font-weight: 550;
  text-align: right;
  overflow-wrap: anywhere;
}

.user-card__note {
  margin: 15px 0 0;
  padding-top: 12px;
  border-top: 1px solid var(--line-soft);
  color: var(--text-faint);
  font-size: 0.7rem;
  line-height: 1.5;
}

.user-card__actions {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--line-soft);
}

.reset-demo-button {
  display: inline-flex;
  width: 100%;
  align-items: center;
  gap: 7px;
  padding: 8px 9px;
  border: 1px solid transparent;
  border-radius: 9px;
  color: var(--danger);
  background: transparent;
  font: inherit;
  font-size: 0.77rem;
  font-weight: 600;
  text-align: left;
  transition: border-color 130ms ease, background 130ms ease;
}

.reset-demo-button:hover {
  border-color: #f1cbc6;
  background: var(--danger-soft);
}

.reset-demo-button :deep(svg) {
  width: 15px;
  height: 15px;
}

.reset-confirm p {
  margin: 0;
  color: var(--text-muted);
  font-size: 0.9rem;
  line-height: 1.55;
}

.reset-confirm :deep(.u-alert),
.reset-confirm [role="alert"] {
  margin-top: 13px;
}

.reset-confirm__footer {
  display: flex;
  width: 100%;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

@media (max-width: 640px) {
  .user-button {
    padding: 2px;
  }

  .user-copy,
  .user-chevron {
    display: none;
  }

  .user-avatar {
    width: 36px;
    height: 36px;
    font-size: 0.68rem;
  }
}
</style>
