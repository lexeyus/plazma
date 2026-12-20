<script setup lang="ts">
import type { ItemStatus, Order, UiColor } from "~/types/order";
import { formatKopecks } from "~/utils/money";
import { getCountSummary } from "~/utils/workflow";

defineProps<{ order: Order }>();
const failedImages = reactive(new Set<number>());

const statusMeta: Record<ItemStatus, { label: string; color: UiColor }> = {
  matched: { label: "Подобрано", color: "success" },
  pending: { label: "Ожидает подбора", color: "warning" },
  not_offered: { label: "Не вошло в предложение", color: "neutral" },
  removed: { label: "Исключено вами", color: "neutral" },
};

function imageAlt(item: Order["items"][number]): string {
  if (item.status === "pending") return `${item.clientName} — позиция ожидает подбора`;
  return item.supplierName ?? item.clientName;
}
</script>

<template>
  <section id="items" class="items-section" aria-labelledby="items-title">
    <header class="items-heading">
      <div>
        <p class="eyebrow">Состав заявки</p>
        <h2 id="items-title" class="items-title">Товарные позиции</h2>
      </div>
      <p class="items-count">{{ getCountSummary(order) }}</p>
    </header>

    <div class="items-list">
      <article
        v-for="item in order.items"
        :key="item.position"
        class="order-item surface-card"
        :data-status="item.status"
        :aria-label="`Позиция ${item.position}: ${item.clientName}`"
      >
        <span class="order-item__index mono" aria-hidden="true">{{ String(item.position).padStart(2, "0") }}</span>

        <div class="order-item__thumb" :class="{ 'is-missing': failedImages.has(item.position) }">
          <NuxtImg
            v-if="!failedImages.has(item.position)"
            :src="item.imageUrl"
            :alt="imageAlt(item)"
            width="164"
            height="164"
            format="webp"
            fit="contain"
            loading="lazy"
            @error="failedImages.add(item.position)"
          />
          <UIcon v-else name="i-lucide-package-open" aria-hidden="true" />
        </div>

        <div class="order-item__body">
          <div class="order-item__topline">
            <UBadge
              :color="statusMeta[item.status].color"
              variant="soft"
              size="sm"
              :label="statusMeta[item.status].label"
            />
          </div>

          <div class="item-compare">
            <div class="item-request">
              <span class="item-kicker">Вы запросили</span>
              <h3 class="item-name">{{ item.clientName }}</h3>
              <p class="item-request__qty">
                <span class="money">{{ item.quantity }}</span> {{ item.unit }}
              </p>
            </div>

            <span class="item-compare__arrow" aria-hidden="true"><UIcon name="i-lucide-arrow-right" /></span>

            <div
              v-if="item.status === 'matched' || item.status === 'removed'"
              class="item-offer"
              :class="{ 'item-offer--removed': item.status === 'removed' }"
            >
              <span class="item-kicker">Предложено</span>
              <p class="item-name item-name--offer">{{ item.supplierName }}</p>
              <div class="item-offer__meta">
                <span v-if="item.supplierSku" class="mono">Артикул {{ item.supplierSku }}</span>
                <span v-if="item.shippingEta && item.status === 'matched'" class="eta">
                  <UIcon name="i-lucide-truck" aria-hidden="true" />
                  {{ item.shippingEta }}
                </span>
              </div>
            </div>

            <div v-else class="item-offer item-offer--waiting">
              <span class="item-kicker">Предложение поставщика</span>
              <p class="item-name item-name--offer">
                {{ item.status === "pending" ? "Ещё подбираем товар" : "Не вошло в предложение" }}
              </p>
              <p class="item-offer__waiting-text">
                {{
                  item.status === "pending"
                    ? "Сообщим, когда появится предложение. Сейчас от вас ничего не требуется. Позиция не включена в счёт и итог."
                    : "Позиция не включена в счёт и итог."
                }}
              </p>
            </div>
          </div>
        </div>

        <div class="order-item__price">
          <span class="item-kicker">Сумма</span>
          <template v-if="item.status === 'matched'">
            <div class="line-total money">{{ formatKopecks(item.lineTotalKopecks) }}</div>
            <div class="line-calc">
              <span class="money">{{ item.quantity }}</span> {{ item.unit }} ×
              <span class="money">{{ formatKopecks(item.unitPriceKopecks) }}</span>
            </div>
          </template>
          <template v-else-if="item.status === 'removed'">
            <div class="line-total line-total--empty" aria-label="Не входит в итог">—</div>
            <div class="line-calc">Исключено из заказа</div>
          </template>
          <template v-else>
            <div class="line-total line-total--empty" aria-label="Цена не указана">—</div>
            <div class="line-calc">
              {{ item.status === "pending" ? "Цена появится после подбора" : "Не входит в итог" }}
            </div>
          </template>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.items-section {
  margin-top: 32px;
  scroll-margin-top: 90px;
}

.items-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 15px;
}

.items-title {
  margin: 4px 0 0;
  color: var(--text-strong);
  font-size: 1.45rem;
  font-weight: 650;
  letter-spacing: -0.028em;
  line-height: 1.25;
}

.items-count {
  max-width: 390px;
  margin: 0 0 2px;
  color: var(--text-muted);
  font-size: 0.8rem;
  line-height: 1.4;
  text-align: right;
}

.items-list {
  display: grid;
  gap: 12px;
}

.order-item {
  display: grid;
  grid-template-columns: 28px 82px minmax(0, 1fr) 162px;
  column-gap: 15px;
  align-items: start;
  padding: 20px 22px 20px 16px;
  border-radius: 20px;
  transition: border-color 160ms ease, box-shadow 160ms ease;
}

.order-item:hover {
  border-color: #d3e2f5;
}

.order-item[data-status="pending"] {
  border-color: var(--warning-line);
  border-style: dashed;
  background: #fffaf0;
  box-shadow: none;
}

.order-item[data-status="not_offered"] {
  border-color: #cbd8e8;
  border-style: dashed;
  background: #fbfcfe;
  box-shadow: none;
}

.order-item[data-status="removed"] {
  border-color: #d8e2ee;
  border-style: dashed;
  background: #fbfcfe;
  box-shadow: none;
}

.order-item__index {
  padding-top: 3px;
  color: var(--text-faint);
  font-size: 0.72rem;
  font-weight: 550;
  letter-spacing: -0.04em;
}

.order-item__thumb {
  display: grid;
  width: 82px;
  height: 82px;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 17px;
  background: #f5f9fe;
}

.order-item[data-status="pending"] .order-item__thumb {
  background: #fff4de;
  border-color: #f1dfbc;
}

.order-item__thumb :deep(img) {
  width: 100%;
  height: 100%;
  padding: 3px;
  object-fit: contain;
  mix-blend-mode: multiply;
}

.order-item__thumb :deep(svg) {
  width: 32px;
  height: 32px;
  color: var(--text-faint);
}

.order-item__body {
  min-width: 0;
}

.order-item__topline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.item-compare {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 20px minmax(0, 1.08fr);
  align-items: start;
  gap: 8px;
}

.item-request,
.item-offer {
  min-width: 0;
}

.item-kicker {
  display: block;
  color: var(--text-faint);
  font-size: 0.65rem;
  font-weight: 680;
  letter-spacing: 0.075em;
  line-height: 1.35;
  text-transform: uppercase;
}

.item-name {
  margin: 4px 0 0;
  color: var(--text-strong);
  font-size: 0.935rem;
  font-weight: 620;
  letter-spacing: -0.008em;
  line-height: 1.42;
  overflow-wrap: anywhere;
}

.item-name--offer {
  font-weight: 590;
}

.item-request__qty {
  margin: 7px 0 0;
  color: var(--text-muted);
  font-size: 0.77rem;
}

.item-compare__arrow {
  display: grid;
  width: 20px;
  height: 20px;
  place-items: center;
  margin-top: 22px;
  border-radius: 50%;
  color: var(--brand);
  background: var(--brand-soft);
}

.item-compare__arrow :deep(svg) {
  width: 12px;
  height: 12px;
  stroke-width: 2.6;
}

.item-offer {
  padding: 10px 12px 11px;
  border: 1px solid #e5f0ff;
  border-radius: 13px;
  background: var(--brand-softer);
}

.item-offer--removed {
  border-color: var(--line);
  background: #ffffff;
}

.item-offer--waiting {
  border-color: transparent;
  background: transparent;
  padding-left: 0;
  padding-top: 2px;
}

.order-item[data-status="pending"] .item-offer--waiting {
  color: var(--warning);
}

.order-item[data-status="pending"] .item-offer--waiting .item-name {
  color: #7e4b11;
}

.item-offer__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 10px;
  margin-top: 8px;
  color: var(--text-muted);
  font-size: 0.69rem;
  line-height: 1.35;
}

.item-offer__meta .mono {
  font-size: 0.65rem;
}

.eta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.eta :deep(svg) {
  width: 13px;
  height: 13px;
  flex: 0 0 auto;
  color: var(--brand-strong);
}

.item-offer__waiting-text {
  margin: 6px 0 0;
  color: var(--text-muted);
  font-size: 0.76rem;
  line-height: 1.42;
}

.order-item__price {
  min-width: 0;
  padding-top: 2px;
  text-align: right;
}

.order-item__price .item-kicker {
  margin-bottom: 3px;
}

.line-total {
  color: var(--text-strong);
  font-size: 1.26rem;
  font-weight: 680;
  letter-spacing: -0.035em;
  line-height: 1.15;
}

.line-total--empty {
  color: var(--text-faint);
  font-size: 1.5rem;
  font-weight: 480;
}

.line-calc {
  margin-top: 5px;
  color: var(--text-muted);
  font-size: 0.69rem;
  line-height: 1.45;
}

@media (max-width: 880px) {
  .order-item {
    grid-template-columns: 72px minmax(0, 1fr);
    column-gap: 14px;
    row-gap: 13px;
    position: relative;
    padding: 17px 16px 16px;
  }

  .order-item__index {
    position: absolute;
    top: 15px;
    right: 16px;
    padding-top: 0;
  }

  .order-item__thumb {
    grid-column: 1;
    grid-row: 1 / span 3;
    width: 72px;
    height: 72px;
    border-radius: 15px;
  }

  .order-item__body {
    grid-column: 2;
    grid-row: 1;
    padding-right: 24px;
  }

  .order-item__price {
    display: grid;
    grid-column: 2;
    grid-row: 2;
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: 10px;
    align-items: baseline;
    padding-top: 11px;
    border-top: 1px solid var(--line-soft);
    text-align: left;
  }

  .order-item__price .item-kicker {
    grid-column: 1 / -1;
    margin-bottom: 2px;
  }

  .order-item__price .line-total {
    margin: 0;
  }

  .order-item__price .line-calc {
    margin: 0;
    align-self: center;
  }

  .item-compare {
    grid-template-columns: minmax(0, 1fr) 18px minmax(0, 1.04fr);
    gap: 7px;
  }

  .item-compare__arrow {
    width: 18px;
    height: 18px;
    margin-top: 21px;
  }
}

@media (max-width: 650px) {
  .items-section {
    margin-top: 25px;
  }

  .items-heading {
    display: block;
    margin-bottom: 13px;
  }

  .items-count {
    margin-top: 7px;
    max-width: none;
    text-align: left;
  }

  .items-title {
    font-size: 1.3rem;
  }

  .item-compare {
    grid-template-columns: minmax(0, 1fr);
    gap: 11px;
  }

  .item-compare__arrow {
    display: none;
  }

  .item-offer {
    padding: 10px 11px;
  }

  .item-offer--waiting {
    padding-left: 0;
    padding-bottom: 0;
  }

  .order-item__body {
    padding-right: 22px;
  }
}

@media (max-width: 370px) {
  .order-item {
    grid-template-columns: 58px minmax(0, 1fr);
    padding: 15px 13px;
  }

  .order-item__thumb {
    width: 58px;
    height: 58px;
    border-radius: 13px;
  }

  .order-item__topline {
    margin-bottom: 7px;
  }
}
</style>
