<script setup lang="ts">
import type { DemoScenario, Order } from "~/types/order";
import { apiErrorMessage } from "~/utils/workflow";

const props = defineProps<{
  scenarios: DemoScenario[];
  currentScenario: string | null;
  apply: (key: string) => Promise<Order>;
}>();
const open = defineModel<boolean>("open", { default: false });

const applyingKey = ref<string | null>(null);
const errorMessage = ref("");
const toast = useToast();

watch(open, (isOpen) => {
  if (isOpen) errorMessage.value = "";
});

async function choose(key: string): Promise<void> {
  if (applyingKey.value) return;
  const scenario = props.scenarios.find((item) => item.key === key);
  applyingKey.value = key;
  errorMessage.value = "";
  try {
    await props.apply(key);
    toast.add({
      title: "Демо-состояние применено",
      description: scenario ? scenario.title : key,
      color: "success",
    });
    open.value = false;
  } catch (error) {
    errorMessage.value = apiErrorMessage(error, "Не удалось применить демо-состояние. Попробуйте ещё раз.");
  } finally {
    applyingKey.value = null;
  }
}
</script>

<template>
  <USlideover
    v-model:open="open"
    title="Демо-состояния"
    description="Посмотрите, как выглядит заявка на разных этапах обработки."
    :dismissible="!applyingKey"
    :ui="{ content: 'w-full sm:max-w-[500px]' }"
  >
    <template #body>
      <div class="demo-panel">
        <div class="demo-panel__note">
          <UIcon name="i-lucide-flask-conical" aria-hidden="true" />
          <p>
            Это витрина состояний для проверки интерфейса. Она действует только на вашу демо-сессию в этом браузере — исходная заявка и другие посетители не меняются.
          </p>
        </div>

        <UAlert
          v-if="errorMessage"
          color="error"
          variant="subtle"
          icon="i-lucide-circle-alert"
          :description="errorMessage"
          role="alert"
        />

        <ul class="demo-list" aria-label="Демо-состояния заявки">
          <li v-for="scenario in scenarios" :key="scenario.key">
            <button
              type="button"
              class="demo-option"
              :class="{ 'demo-option--active': currentScenario === scenario.key }"
              :aria-pressed="currentScenario === scenario.key"
              :disabled="applyingKey !== null"
              @click="choose(scenario.key)"
            >
              <span class="demo-option__text">
                <span class="demo-option__title">{{ scenario.title }}</span>
                <span class="demo-option__description">{{ scenario.description }}</span>
              </span>
              <span class="demo-option__marker" aria-hidden="true">
                <UIcon v-if="applyingKey === scenario.key" name="i-lucide-loader-circle" class="demo-spin" />
                <UIcon v-else-if="currentScenario === scenario.key" name="i-lucide-check" />
                <UIcon v-else name="i-lucide-chevron-right" />
              </span>
            </button>
          </li>
        </ul>

        <p class="demo-panel__fine">
          После изменения заказа состояние станет пользовательским. Выбрать готовый сценарий можно снова в любой момент.
        </p>
      </div>
    </template>
  </USlideover>
</template>

<style scoped>
.demo-panel {
  display: grid;
  gap: 17px;
}

.demo-panel__note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px 14px;
  border: 1px solid #dceaff;
  border-radius: 15px;
  color: #365d8b;
  background: var(--brand-softer);
  font-size: 0.82rem;
  line-height: 1.5;
}

.demo-panel__note :deep(svg) {
  width: 18px;
  height: 18px;
  flex: 0 0 auto;
  margin-top: 2px;
  color: var(--brand-strong);
}

.demo-panel__note p {
  margin: 0;
}

.demo-list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.demo-option {
  display: flex;
  width: 100%;
  align-items: flex-start;
  justify-content: space-between;
  gap: 13px;
  padding: 13px 13px 13px 15px;
  border: 1px solid var(--line);
  border-radius: 15px;
  color: var(--text-base);
  background: #fff;
  text-align: left;
  transition: border-color 140ms ease, background 140ms ease, box-shadow 140ms ease;
}

.demo-option:hover:not(:disabled) {
  border-color: #b9d4ff;
  background: var(--brand-softer);
}

.demo-option:disabled {
  cursor: wait;
  opacity: 0.72;
}

.demo-option--active {
  border-color: #9fc5ff;
  background: var(--brand-soft);
  box-shadow: inset 3px 0 0 var(--brand);
}

.demo-option__text {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 3px;
}

.demo-option__title {
  color: var(--text-strong);
  font-size: 0.92rem;
  font-weight: 650;
}

.demo-option__description {
  color: var(--text-muted);
  font-size: 0.78rem;
  line-height: 1.42;
}

.demo-option__marker {
  display: grid;
  width: 25px;
  height: 25px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 8px;
  color: var(--text-faint);
  background: var(--surface-soft);
}

.demo-option--active .demo-option__marker {
  color: #fff;
  background: var(--brand);
}

.demo-option__marker :deep(svg) {
  width: 15px;
  height: 15px;
}

.demo-panel__fine {
  margin: 0;
  color: var(--text-faint);
  font-size: 0.73rem;
  line-height: 1.5;
}

.demo-spin {
  animation: demo-spin 850ms linear infinite;
}

@keyframes demo-spin {
  to { transform: rotate(360deg); }
}
</style>
