<script setup lang="ts">
import type { Payer } from "~/types/order";

defineProps<{ payer: Payer }>();
</script>

<template>
  <section class="surface-card payer-card" aria-labelledby="payer-title">
    <header class="payer-card__head">
      <div>
        <p class="eyebrow">Реквизиты</p>
        <h2 id="payer-title" class="payer-title">Плательщик</h2>
      </div>
      <UBadge color="neutral" variant="soft" size="sm" label="Учебные реквизиты" />
    </header>

    <p class="payer-name">{{ payer.name }}</p>

    <dl class="payer-grid">
      <div class="payer-field payer-field--full">
        <dt>Адрес</dt>
        <dd>{{ payer.address }}</dd>
      </div>
      <div class="payer-field">
        <dt>ИНН</dt>
        <dd class="mono">{{ payer.inn }}</dd>
      </div>
      <div class="payer-field">
        <dt>КПП</dt>
        <dd class="mono">{{ payer.kpp }}</dd>
      </div>
      <div class="payer-field payer-field--full">
        <dt>Email</dt>
        <dd class="wrap-anywhere"><a :href="`mailto:${payer.email}`">{{ payer.email }}</a></dd>
      </div>
    </dl>

    <p class="payer-note">{{ payer.note }}</p>
  </section>
</template>

<style scoped>
.payer-card {
  margin-top: 16px;
  padding: 22px 24px 20px;
}

.payer-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.payer-title {
  margin: 4px 0 0;
  color: var(--text-strong);
  font-size: 1.07rem;
  font-weight: 640;
  letter-spacing: -0.015em;
}

.payer-name {
  margin: 13px 0 0;
  color: var(--text-base);
  font-size: 0.9rem;
  font-weight: 620;
  line-height: 1.4;
}

.payer-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 13px 14px;
  margin: 15px 0 0;
}

.payer-field--full {
  grid-column: 1 / -1;
}

.payer-field dt {
  color: var(--text-faint);
  font-size: 0.67rem;
  font-weight: 650;
  letter-spacing: 0.035em;
  text-transform: uppercase;
}

.payer-field dd {
  margin: 3px 0 0;
  color: var(--text-base);
  font-size: 0.8rem;
  line-height: 1.45;
}

.payer-field dd a {
  color: var(--brand-strong);
  text-decoration: none;
}

.payer-field dd a:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.payer-field dd.mono {
  font-size: 0.74rem;
  letter-spacing: -0.015em;
}

.payer-note {
  margin: 17px 0 0;
  padding-top: 13px;
  border-top: 1px solid var(--line-soft);
  color: var(--text-faint);
  font-size: 0.69rem;
  line-height: 1.45;
}

@media (max-width: 520px) {
  .payer-card {
    padding: 20px 19px 18px;
  }
}
</style>
