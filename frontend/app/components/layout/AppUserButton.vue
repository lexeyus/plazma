<script setup lang="ts">
const { profile } = useProfile();

const fullName = computed(() => profile.value?.name ?? "Учебный покупатель");
const initials = computed(() => {
  const words = fullName.value
    .replace(/[«»"]/g, "")
    .split(/\s+/)
    .filter((word) => word && !["ООО", "АО", "ОАО", "ЗАО"].includes(word.toUpperCase()));
  return words.slice(0, 2).map((word) => word[0]?.toUpperCase()).join("") || "УП";
});
</script>

<template>
  <UPopover :ui="{ content: 'w-80 max-w-[calc(100vw-24px)] p-0' }">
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
      </div>
    </template>
  </UPopover>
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
