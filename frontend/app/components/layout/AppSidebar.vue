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
  <aside class="cabinet-sidebar">
    <nav class="side-nav" aria-label="Разделы кабинета">
      <p class="side-nav__caption">Кабинет</p>
      <NuxtLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="side-link"
        :class="{ 'is-active': isActive(link.to) }"
        :aria-current="isActive(link.to) ? 'page' : undefined"
      >
        <UIcon :name="link.icon" class="side-link__icon" aria-hidden="true" />
        <span>{{ link.label }}</span>
      </NuxtLink>
    </nav>
  </aside>
</template>

<style scoped>
.cabinet-sidebar {
  position: sticky;
  top: 94px;
  align-self: start;
  padding-top: 26px;
}

.side-nav {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.side-nav__caption {
  margin: 0 0 8px 13px;
  color: var(--text-faint);
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}

.side-link {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 45px;
  padding: 10px 13px;
  border: 1px solid transparent;
  border-radius: 14px;
  color: var(--text-muted);
  font-size: 0.91rem;
  font-weight: 600;
  text-decoration: none;
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
}

.side-link:hover {
  color: var(--brand-strong);
  background: rgba(255, 255, 255, 0.7);
}

.side-link.is-active {
  border-color: #d5e5fc;
  color: var(--brand-strong);
  background: #ffffff;
  box-shadow: 0 10px 24px -24px rgba(15, 35, 75, 0.55);
}

.side-link.is-active::before {
  position: absolute;
  top: 10px;
  bottom: 10px;
  left: -1px;
  width: 3px;
  border-radius: 0 4px 4px 0;
  background: var(--brand);
  content: "";
}

.side-link__icon {
  width: 19px;
  height: 19px;
  flex: 0 0 auto;
}

@media (max-width: 900px) {
  .cabinet-sidebar {
    position: fixed;
    top: auto;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 45;
    padding: 0;
    border-top: 1px solid rgba(214, 226, 241, 0.95);
    background: rgba(255, 255, 255, 0.96);
    box-shadow: 0 -14px 35px -28px rgba(15, 35, 75, 0.45);
    backdrop-filter: blur(14px);
  }

  .side-nav {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    width: min(100% - 24px, 520px);
    margin: 0 auto;
    padding: 7px 0 calc(7px + env(safe-area-inset-bottom));
  }

  .side-nav__caption {
    display: none;
  }

  .side-link {
    justify-content: center;
    min-height: 46px;
    border-radius: 12px;
    font-size: 0.79rem;
  }

  .side-link.is-active::before {
    top: auto;
    right: 25%;
    bottom: -1px;
    left: 25%;
    width: auto;
    height: 3px;
    border-radius: 4px 4px 0 0;
  }
}
</style>
