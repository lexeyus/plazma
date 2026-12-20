<template>
  <div class="cabinet-shell">
    <a class="skip-link" href="#main-content">Перейти к содержанию</a>
    <AppHeader />

    <div class="cabinet-container cabinet-frame">
      <AppSidebar />
      <div class="cabinet-body">
        <main id="main-content" class="cabinet-main" tabindex="-1">
          <TrainingNotice />
          <slot />
        </main>

        <footer class="site-footer">
          <p>
            Учебный прототип кабинета покупателя. Реквизиты, товары и документы вымышлены — не для реальных платежей.
          </p>
          <a href="#main-content">Наверх ↑</a>
        </footer>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cabinet-shell {
  min-height: 100vh;
  padding-bottom: 26px;
}

.skip-link {
  position: fixed;
  top: -80px;
  left: 16px;
  z-index: 100;
  padding: 10px 14px;
  border-radius: 10px;
  color: #fff;
  background: var(--brand-strong);
  font-size: 0.85rem;
  font-weight: 600;
  text-decoration: none;
}

.skip-link:focus {
  top: 12px;
}

.cabinet-frame {
  display: grid;
  grid-template-columns: 208px minmax(0, 1fr);
  align-items: start;
  gap: 32px;
}

.cabinet-body {
  min-width: 0;
}

.cabinet-main {
  min-width: 0;
  padding-bottom: 36px;
}

.cabinet-main:focus {
  outline: none;
}

.site-footer {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding-top: 22px;
  border-top: 1px solid var(--line);
  color: var(--text-faint);
  font-size: 0.73rem;
  line-height: 1.5;
}

.site-footer p {
  max-width: 760px;
  margin: 0;
}

.site-footer a {
  flex: 0 0 auto;
  color: var(--text-muted);
  font-weight: 600;
  text-decoration: none;
}

.site-footer a:hover {
  color: var(--brand-strong);
}

@media (max-width: 900px) {
  .cabinet-frame {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }

  .cabinet-body {
    padding-bottom: 78px;
  }
}

@media (max-width: 640px) {
  .site-footer {
    flex-direction: column;
    gap: 9px;
  }
}
</style>
