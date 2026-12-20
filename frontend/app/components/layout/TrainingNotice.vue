<template>
  <aside class="training-notice" role="note" aria-label="Учебный характер прототипа">
    <UIcon name="i-lucide-info" class="training-notice__icon" aria-hidden="true" />
    <p>
      <strong>Учебный прототип.</strong>
      Реквизиты и документы вымышлены — не используйте их для реальных платежей.
    </p>
  </aside>
</template>

<style scoped>
.training-notice {
  display: flex;
  width: fit-content;
  max-width: 100%;
  align-items: flex-start;
  gap: 9px;
  margin-top: 16px;
  padding: 9px 14px 9px 12px;
  border: 1px solid #d6e7ff;
  border-radius: 16px;
  color: #355a85;
  background: rgba(237, 245, 255, 0.85);
  font-size: 0.8rem;
  line-height: 1.45;
}

.training-notice__icon {
  width: 16px;
  height: 16px;
  flex: 0 0 auto;
  margin-top: 2px;
  color: var(--brand-strong);
}

.training-notice strong {
  color: #244a76;
  font-weight: 670;
}

@media (max-width: 620px) {
  .training-notice {
    border-radius: 14px;
    font-size: 0.76rem;
  }
}
</style>
