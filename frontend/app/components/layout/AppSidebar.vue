<script setup lang="ts">
const route = useRoute();

const links = [
  { label: "Заказы", to: "/", icon: "i-lucide-clipboard-list" },
  { label: "Счета", to: "/invoices", icon: "i-lucide-receipt-text" },
] as const;

function isActive(to: string): boolean {
  if (to === "/") return route.path === "/" || route.path.startsWith("/orders/");
  return route.path === to || route.path.startsWith(`${to}/`);
}
</script>

<template>
  <aside
    data-testid="cabinet-sidebar"
    class="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:border-t max-lg:border-default max-lg:bg-default/95 max-lg:backdrop-blur-lg lg:sticky lg:top-24 lg:self-start lg:pt-6"
  >
    <nav
      class="flex flex-col gap-1 max-lg:mx-auto max-lg:grid max-lg:w-full max-lg:max-w-md max-lg:grid-cols-2 max-lg:gap-1.5 max-lg:px-3 max-lg:pt-2 max-lg:pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
      aria-label="Разделы кабинета"
    >
      <p class="mb-2 ps-3 text-xs font-bold tracking-wider text-dimmed uppercase max-lg:hidden">Кабинет</p>
      <UButton
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        :icon="link.icon"
        block
        size="lg"
        :color="isActive(link.to) ? 'primary' : 'neutral'"
        :variant="isActive(link.to) ? 'soft' : 'ghost'"
        :aria-current="isActive(link.to) ? 'page' : undefined"
        class="justify-start max-lg:justify-center"
      >
        {{ link.label }}
      </UButton>
    </nav>
  </aside>
</template>
