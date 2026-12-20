<template>
  <header class="sticky top-0 z-40 border-b border-default/80 bg-default/85 backdrop-blur-md">
    <UContainer class="flex min-h-18 items-center justify-between gap-6 max-sm:min-h-16 max-sm:gap-3">
      <NuxtLink
        class="inline-flex items-center gap-3 rounded-xl text-highlighted outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary/40 max-sm:gap-2.5"
        to="/"
        aria-label="Кабинет покупателя — к заказам"
      >
        <span
          class="grid size-10 flex-none place-items-center rounded-xl bg-linear-to-br from-primary to-primary/80 text-inverted shadow-sm max-sm:size-9"
          aria-hidden="true"
        >
          <svg class="size-6 max-sm:size-5" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M8 11.5 16 7l8 4.5v9L16 25l-8-4.5v-9Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
            <path d="M8 11.5 16 16l8-4.5M16 16v9" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
          </svg>
        </span>
        <span class="flex flex-col leading-none">
          <span class="text-base font-semibold tracking-tight">Кабинет покупателя</span>
          <span class="mt-1 text-xs font-medium text-dimmed max-sm:hidden">учебный прототип</span>
        </span>
      </NuxtLink>

      <AppUserButton />
    </UContainer>
  </header>
</template>
