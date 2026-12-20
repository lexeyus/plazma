<script setup lang="ts">
const emit = defineEmits<{ openDemo: [] }>();
</script>

<template>
  <header class="site-header">
    <div class="app-container site-header__inner">
      <a class="brand" href="/" aria-label="Кабинет покупателя — к заявке">
        <span class="brand__mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M8 11.5 16 7l8 4.5v9L16 25l-8-4.5v-9Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
            <path d="M8 11.5 16 16l8-4.5M16 16v9" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
          </svg>
        </span>
        <span class="brand__text">
          <span class="brand__name">Кабинет покупателя</span>
          <span class="brand__sub">учебный прототип</span>
        </span>
      </a>

      <div class="site-header__side">
        <nav class="site-header__nav" aria-label="Разделы заявки">
          <a class="site-nav__link" href="#items">Состав заявки</a>
          <a class="site-nav__link" href="#payment">Оплата и счёт</a>
        </nav>
        <UButton
          class="demo-button demo-button--wide"
          color="neutral"
          variant="outline"
          icon="i-lucide-sliders-horizontal"
          label="Демо-состояния"
          @click="emit('openDemo')"
        />
        <UButton
          class="demo-button demo-button--compact"
          color="neutral"
          variant="outline"
          icon="i-lucide-sliders-horizontal"
          aria-label="Открыть демо-состояния"
          @click="emit('openDemo')"
        />
      </div>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  border-bottom: 1px solid rgba(227, 234, 244, 0.9);
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(16px);
}

.site-header__inner {
  display: flex;
  min-height: 72px;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 11px;
  color: var(--text-strong);
  text-decoration: none;
}

.brand__mark {
  display: grid;
  width: 38px;
  height: 38px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 12px;
  color: white;
  background: linear-gradient(145deg, #348fff 0%, #1668dd 100%);
  box-shadow: 0 8px 16px -9px rgba(29, 122, 252, 0.85);
}

.brand__mark svg {
  width: 26px;
  height: 26px;
}

.brand__text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}

.brand__name {
  font-size: 1rem;
  font-weight: 670;
  letter-spacing: -0.01em;
}

.brand__sub {
  margin-top: 3px;
  color: var(--text-faint);
  font-size: 0.69rem;
  font-weight: 500;
}

.site-header__side {
  display: flex;
  align-items: center;
  gap: 24px;
}

.site-header__nav {
  display: flex;
  align-items: center;
  gap: 26px;
}

.site-nav__link {
  color: var(--text-muted);
  font-size: 0.875rem;
  font-weight: 550;
  text-decoration: none;
  transition: color 140ms ease;
}

.site-nav__link:hover {
  color: var(--brand-strong);
}

.demo-button--compact {
  display: none;
}

@media (max-width: 900px) {
  .site-header__nav {
    display: none;
  }
}

@media (max-width: 620px) {
  .site-header__inner {
    min-height: 64px;
    gap: 12px;
  }

  .brand {
    gap: 9px;
  }

  .brand__mark {
    width: 34px;
    height: 34px;
    border-radius: 10px;
  }

  .brand__mark svg {
    width: 23px;
    height: 23px;
  }

  .brand__name {
    font-size: 0.925rem;
  }

  .brand__sub {
    display: none;
  }

  .demo-button--wide {
    display: none;
  }

  .demo-button--compact {
    display: inline-flex;
  }
}
</style>
