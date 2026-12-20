<template>
  <div class="min-h-screen bg-muted pb-6 text-default">
    <a
      class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3.5 focus:py-2 focus:text-sm focus:font-semibold focus:text-inverted"
      href="#main-content"
    >
      Перейти к содержанию
    </a>
    <AppHeader />

    <UContainer class="grid items-start gap-8 lg:grid-cols-[208px_minmax(0,1fr)]">
      <AppSidebar />
      <div class="min-w-0 max-lg:pb-20">
        <main id="main-content" class="min-w-0 pb-9 outline-none" tabindex="-1">
          <TrainingNotice />
          <slot />
        </main>

        <footer
          class="flex items-start justify-between gap-5 border-t border-default pt-5 text-xs leading-relaxed text-dimmed max-sm:flex-col max-sm:gap-2"
        >
          <p class="m-0 max-w-3xl">
            Учебный прототип кабинета покупателя. Реквизиты, товары и документы вымышлены — не для реальных платежей.
          </p>
          <a href="#main-content" class="shrink-0 font-semibold text-muted hover:text-primary">Наверх ↑</a>
        </footer>
      </div>
    </UContainer>
  </div>
</template>
