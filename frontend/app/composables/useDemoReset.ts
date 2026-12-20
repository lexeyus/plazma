import { apiErrorMessage } from "~/utils/workflow";

export function useDemoReset() {
  const api = useDemoApiContext();
  const pending = ref(false);
  const error = ref("");

  async function resetDemo(): Promise<boolean> {
    if (pending.value) return false;
    pending.value = true;
    error.value = "";
    try {
      await $fetch("/api/demo/reset", {
        method: "POST",
        baseURL: api.baseURL,
        headers: api.headers,
      });
      clearNuxtData();
      await navigateTo("/", { replace: true });
      return true;
    } catch (cause) {
      error.value = apiErrorMessage(cause, "Не удалось сбросить демо-данные. Попробуйте ещё раз.");
      return false;
    } finally {
      pending.value = false;
    }
  }

  return { pending, error, resetDemo };
}
