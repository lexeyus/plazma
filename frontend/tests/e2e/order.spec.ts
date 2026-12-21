import { readFile } from "node:fs/promises";
import { test as base, expect, type Page } from "@playwright/test";

const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await use(errors);
    expect(errors, "Браузер не должен писать ошибки в консоль").toEqual([]);
  },
});

const RECENT_STATES = [
  "cancelled",
  "clarification",
  "completed",
  "offer_ready",
  "payment_processing",
  "processing",
  "shipped",
  "sourcing",
];

async function gotoList(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.locator('[data-testid=orders-page][data-hydrated="true"]')).toBeVisible();
}

async function gotoDetail(page: Page, number = "853933"): Promise<void> {
  await page.goto("/orders/" + number);
  await expect(page.locator('[data-testid=order-page][data-hydrated="true"]')).toBeVisible();
}

function currentStatus(page: Page) {
  return page.locator('[data-testid=timeline-step][aria-current="step"] [data-testid=timeline-label]');
}

function card(page: Page, number: string) {
  return page
    .locator("[data-testid=order-card]")
    .filter({ has: page.locator('[data-testid=order-card-number]', { hasText: number }) });
}


async function expectStatusBadgesFitTopRight(page: Page): Promise<void> {
  const cards = page.locator("[data-testid=order-card]");
  for (const cardNode of await cards.all()) {
    const cardBox = await cardNode.boundingBox();
    const badgeBox = await cardNode.getByTestId("status-badge").boundingBox();
    const numberBox = await cardNode.getByTestId("order-card-number").boundingBox();
    expect(cardBox && badgeBox && numberBox).toBeTruthy();
    expect(badgeBox!.x + badgeBox!.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width + 0.5);
    const rightGap = cardBox!.x + cardBox!.width - (badgeBox!.x + badgeBox!.width);
    expect(rightGap).toBeGreaterThanOrEqual(0);
    expect(rightGap).toBeLessThan(30);
    expect(badgeBox!.y - cardBox!.y).toBeLessThan(60);
    expect(Math.abs(badgeBox!.y - numberBox!.y)).toBeLessThan(24);
  }
  await expect(page.locator("[data-testid=order-card-arrow]:visible")).toHaveCount(0);
}

async function openStatusPopover(page: Page): Promise<void> {
  await page.getByTestId("status-filter-button").click();
  await expect(page.getByRole("checkbox", { name: /Отгружено/ })).toBeVisible();
}

test("orders landing: eight states, five photos and animated status glyphs", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoList(page);

  await expect(page.locator("h1")).toHaveText("Заказы");
  await expect(page.locator("[data-testid=order-card]")).toHaveCount(8);
  await expect(page.locator("[data-testid=filters-summary]")).toContainText("Показано 8 из 18");
  await expect(page.locator("[data-testid=order-card]").first()).toContainText("№ 853933");
  await expect(page.locator("h1 .eyebrow")).toHaveCount(0);
  await expect(page.locator("h1")).not.toContainText("Кабинет покупателя");
  await expect(page.locator("h1")).not.toContainText("Следите за подбором товаров");

  const states = await page
    .locator("[data-testid=order-card] [data-testid=status-badge]")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-state")).sort());
  expect(states).toEqual(RECENT_STATES);

  for (const node of await page.locator("[data-testid=order-card]").all()) {
    await expect(node.locator("[data-testid=order-card-thumb] img")).toHaveCount(5);
  }

  await expect(page.locator('[data-status-animation="sourcing"]')).toHaveCount(1);
  await expect(page.locator('[data-status-animation="shipped"]')).toHaveCount(1);
  const sourcingAnimation = await page
    .locator('[data-status-animation="sourcing"] .scan')
    .evaluate((element) => getComputedStyle(element).animationName);
  const shippedAnimation = await page
    .locator('[data-status-animation="shipped"] .road')
    .evaluate((element) => getComputedStyle(element).animationName);
  expect(sourcingAnimation).not.toBe("none");
  expect(shippedAnimation).not.toBe("none");

  await expect(page.locator("header nav")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Демо-состояния" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Состав заявки" })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Разделы кабинета" }).getByRole("link")).toHaveCount(2);
  await expect(page.getByTestId("order-card-arrow").first()).toBeVisible();

  await expect(card(page, "853932").locator("[data-testid=order-card-count]")).toHaveText("9/10 товаров обработано");
  await expect(card(page, "853931").locator("[data-testid=order-card-count]")).toHaveText("9/10 товаров обработано");
  await expect(card(page, "853928").locator("[data-testid=order-card-count]")).toHaveText("9 товаров обработано");
  await expect(card(page, "853929").locator("[data-testid=order-card-count]")).toHaveText("7/10 товаров обработано");
});

test("filters: status popover, periods, hidden cancelled and URL restoration", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoList(page);
  const cards = page.locator("[data-testid=order-card]");
  const previousYear = String(new Date().getFullYear() - 1);
  const filters = page.getByTestId("order-filters");
  const filterHeightBefore = (await filters.boundingBox())?.height ?? 0;

  await openStatusPopover(page);
  await expect(page.getByRole("checkbox")).toHaveCount(8);
  await page.getByRole("checkbox", { name: /Отгружено/ }).click();
  await page.getByRole("button", { name: "Готово", exact: true }).click();
  await expect(cards).toHaveCount(1);
  await expect(page.getByTestId("status-filter-button")).toContainText("Статус: Отгружено");
  await expect(page).toHaveURL(/status=shipped/);
  await expect(page.getByRole("button", { name: "Сбросить фильтры" })).toBeVisible();
  const filterHeightAfter = (await filters.boundingBox())?.height ?? 0;
  expect(filterHeightBefore).toBeGreaterThan(0);
  expect(Math.abs(filterHeightAfter - filterHeightBefore)).toBeLessThan(1);

  await page.getByRole("button", { name: "Сбросить фильтры" }).click();
  await expect(cards).toHaveCount(8);
  await openStatusPopover(page);
  await page.getByRole("checkbox", { name: /Подбираем товары/ }).click();
  await page.getByRole("checkbox", { name: /Отгружено/ }).click();
  await page.getByRole("button", { name: "Готово", exact: true }).click();
  await expect(cards).toHaveCount(2);
  await page.getByRole("button", { name: "Сбросить фильтры" }).click();

  await page.getByRole("button", { name: previousYear, exact: true }).click();
  await expect(cards).toHaveCount(4);
  await expect(page).toHaveURL(new RegExp("period=" + previousYear));
  const hideSwitch = page.getByRole("switch", { name: "Скрыть отменённые" });
  await expect(hideSwitch).toHaveAttribute("aria-checked", "false");
  await hideSwitch.click();
  await expect(cards).toHaveCount(3);

  await cards.first().getByRole("link").click();
  await expect(page).toHaveURL(/\/orders\//);
  await page.goBack();
  await expect(page.locator('[data-testid=orders-page][data-hydrated="true"]')).toBeVisible();
  await expect(page.getByRole("button", { name: previousYear, exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(cards).toHaveCount(3);

  await page.getByRole("button", { name: "Сбросить фильтры" }).click();
  await openStatusPopover(page);
  await page.getByRole("checkbox", { name: /Отменено/ }).click();
  await page.getByRole("button", { name: "Готово", exact: true }).click();
  await expect(cards).toHaveCount(1);
  await page.getByRole("switch", { name: "Скрыть отменённые" }).click();
  await expect(cards).toHaveCount(0);
  await expect(page.locator("[data-testid=filter-empty-state]")).toContainText("По выбранным фильтрам заявок нет");
  await page.locator("[data-testid=filter-empty-state]").getByRole("button", { name: "Сбросить фильтры" }).click();
  await expect(cards).toHaveCount(8);
});

test("header user button, sidebar and invoices navigation", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoList(page);
  const sideNav = page.getByRole("navigation", { name: "Разделы кабинета" });
  await expect(sideNav.getByRole("link", { name: "Заказы" })).toHaveAttribute("aria-current", "page");
  await expect(page.locator("header nav")).toHaveCount(0);

  const userButton = page.getByRole("button", { name: /Текущий пользователь: ООО Учебный покупатель/ });
  await expect(userButton).toBeVisible();
  await userButton.click();
  await expect(page.getByText("Учебный профиль", { exact: true })).toBeVisible();
  await expect(page.getByText("buyer@example.com", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Сбросить демо-данные" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("buyer@example.com", { exact: true })).toHaveCount(0);

  await sideNav.getByRole("link", { name: "Счета" }).click();
  await expect(page.locator('[data-testid=invoices-page][data-hydrated="true"]')).toBeVisible();
  await expect(page.getByRole("heading", { name: "Счета", level: 1 })).toBeVisible();
  await expect(sideNav.getByRole("link", { name: "Счета" })).toHaveAttribute("aria-current", "page");
});

test("order card opens the detail and the back link returns to the list", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoList(page);
  await page.getByRole("link", { name: /Открыть заявку № 853933/ }).click();
  await expect(page).toHaveURL(/\/orders\/853933$/);
  await expect(page.locator('[data-testid=order-page][data-hydrated="true"]')).toBeVisible();
  await expect(currentStatus(page)).toHaveText("Подбираем товары");
  await expect(page.getByRole("navigation", { name: "Разделы кабинета" }).getByRole("link", { name: "Заказы" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await page.getByRole("link", { name: "Все заказы" }).click();
  await expect(page.locator('[data-testid=orders-page][data-hydrated="true"]')).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test("offer detail: cleaned header, merged progress card, compact requisites and single price heading", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoDetail(page, "853932");

  await expect(page.locator(".order-hero, .payer-card, #status-title")).toHaveCount(0);
  await expect(page.locator("h1 .eyebrow")).toHaveCount(0);
  await expect(page.getByText("Учебные данные", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Здесь видно, что уже сделано, что происходит сейчас и что будет дальше.", { exact: true })).toHaveCount(0);

  const requisites = page.locator("[data-testid=requisites]");
  await expect(requisites).toContainText("ООО Учебный покупатель");
  await expect(requisites).toContainText("0000000000");
  await expect(requisites).toContainText("buyer@example.com");
  await expect(requisites).toContainText("Учебный адрес, дом 0");

  await expect(page.locator("[data-testid=order-progress]")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ход обработки", level: 2 })).toBeVisible();
  await expect(page.locator("[data-testid=order-progress]")).not.toContainText("Как проходит заявка");
  await expect(page.locator("[data-testid=order-progress]")).not.toContainText("Оплата учитывается отдельно");
  await expect(page.locator(".timeline__now")).toHaveCount(0);
  await expect(currentStatus(page)).toHaveText("Предложение готово");
  await expect(page.locator("[data-testid=progress-value]")).toContainText("9");
  await expect(page.locator("[data-testid=progress-value]")).toContainText("10");
  await expect(page.locator("[data-testid=progress-label]")).toHaveText("позиций обработано");
  await expect(page.locator("[data-testid=order-progress]")).not.toContainText("Подбор");
  await expect(page.locator("[data-testid=next-step-icon]")).toHaveAttribute("data-state", "offer_ready");
  await expect(page.locator("#process-title")).toHaveText("Ход обработки");

  await expect(page.locator("#summary-title")).toHaveText("Сумма заявки");
  await expect(page.locator("[data-testid=summary-card] h2")).toHaveCount(1);
  await expect(page.locator(".summary-count")).toHaveCount(0);
  await expect(page.locator("[data-testid=summary-card]")).not.toContainText("9 из 10");
  await expect(page.locator("[data-testid=summary-card]")).not.toContainText("Учебный документ");
  await expect(page.locator("[data-testid=payment-panel]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Оплатить", exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /Оплатить счёт/ })).toHaveCount(0);
  await expect(page.locator("[data-testid=download-link]")).toHaveCount(1);
  await expect(page.locator("[data-testid=item-index]")).toHaveCount(0);
  const firstItem = page.locator("[data-testid=order-item]").first();
  await expect(firstItem.locator("[data-testid=item-thumb]")).toBeVisible();
  await expect(firstItem.locator("[data-testid=item-qty]")).toHaveText("8 шт.");
  await expect(firstItem.locator("[data-testid=item-request-topline] [data-testid=item-status]")).toContainText("Подобрано");
  const itemBox = await firstItem.boundingBox();
  const badgeBox = await firstItem.locator("[data-testid=item-status]").boundingBox();
  const qtyBox = await firstItem.locator("[data-testid=item-qty]").boundingBox();
  const nameBox = await firstItem.locator("[data-testid=item-request-name-row] [data-testid=item-name]").boundingBox();
  expect(itemBox && badgeBox && qtyBox && nameBox).toBeTruthy();
  expect(Math.abs((badgeBox!.x + badgeBox!.width) - (itemBox!.x + itemBox!.width))).toBeLessThan(40);
  expect(badgeBox!.y - itemBox!.y).toBeLessThan(45);
  expect(qtyBox!.x).toBeGreaterThan(itemBox!.x + itemBox!.width / 2);
  expect(qtyBox!.y - nameBox!.y).toBeGreaterThanOrEqual(-2);
  expect(qtyBox!.y - nameBox!.y).toBeLessThan(12);
  await expect(firstItem.locator("[data-testid=item-unit-price]")).toContainText("2 038 ₽ / шт.");

  const excludedLink = page.locator("[data-testid=excluded-link]");
  await expect(excludedLink).toContainText("1 не вошла в предложение");
  await excludedLink.click();
  await expect(page).toHaveURL(/#excluded-items$/);
  await expect(page.locator("#excluded-items")).toBeInViewport();
  await expect(page.locator("#excluded-items [data-testid=order-item]")).toHaveCount(1);

  await gotoDetail(page, "853933");
  await expect(page.locator("[data-testid=download-link]")).toHaveCount(0);
  await expect(page.locator("[data-testid=invoice-pending]")).toContainText("Счёт появится");
  expect((await page.request.get("/api/orders/853933/invoice")).status()).toBe(404);
});

test("saving an offer edit returns the order to sourcing and hides the invoice", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoDetail(page, "853932");
  await expect(currentStatus(page)).toHaveText("Предложение готово");

  await page.getByRole("button", { name: "Редактировать" }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("перейдёт в статус «Подбираем товары»");
  await expect(page.locator("[data-testid=draft-row]")).toHaveCount(9);
  await expect(page.getByRole("button", { name: "Сохранить изменения" })).toBeDisabled();

  await page.getByRole("spinbutton", { name: /^Количество позиции/ }).first().fill("10");
  await expect(page.locator("[data-testid=edit-footer-totals]")).toContainText("135 862 ₽");
  await page.getByRole("button", { name: "Сохранить изменения" }).click();
  await expect(dialog).toBeHidden();

  await expect(currentStatus(page)).toHaveText("Подбираем товары");
  await expect(page.locator("[data-testid=progress-revision]")).toContainText("редакция 1");
  await expect(page.locator("[data-testid=summary-amount]")).toHaveText("135 862 ₽");
  await expect(page.locator("[data-testid=estimate-note]")).toContainText("Сумма предварительная");
  await expect(page.locator("[data-testid=download-link]")).toHaveCount(0);
  await expect(page.locator("[data-testid=invoice-pending]")).toContainText("Счёт появится");
  await expect(page.getByRole("button", { name: "Редактировать" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Оплатить" })).toHaveCount(0);

  await page.getByRole("link", { name: "Все заказы" }).click();
  await expect(page.locator('[data-testid=orders-page][data-hydrated="true"]')).toBeVisible();
  const editedCard = card(page, "853932");
  await expect(editedCard.locator("[data-testid=status-badge]")).toContainText("Подбираем товары");
  await expect(editedCard).toContainText("135 862 ₽");
  await expect(editedCard).not.toContainText("Предложение готово");
});

test("removing a line before saving moves it to excluded and returns to sourcing", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoDetail(page, "853932");
  await page.getByRole("button", { name: "Редактировать" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();

  const firstRow = page.locator("[data-testid=draft-row]").first();
  await firstRow.getByRole("button", { name: "Убрать" }).click();
  await expect(firstRow).toContainText("Исключена из заказа");
  await expect(page.locator("[data-testid=edit-footer-totals]")).toContainText("115 482 ₽");
  await firstRow.getByRole("button", { name: "Вернуть" }).click();
  await expect(page.locator("[data-testid=edit-footer-totals]")).toContainText("131 786 ₽");
  await expect(page.getByRole("button", { name: "Сохранить изменения" })).toBeDisabled();

  await firstRow.getByRole("button", { name: "Убрать" }).click();
  await page.getByRole("button", { name: "Сохранить изменения" }).click();
  await expect(currentStatus(page)).toHaveText("Подбираем товары");
  await expect(page.locator("[data-testid=summary-amount]")).toHaveText("115 482 ₽");
  await expect(page.locator("[data-testid=excluded-link]")).toContainText("1 исключена вами");
  const removed = page.locator('#excluded-items [data-testid=order-item][data-status="removed"]');
  await expect(removed).toHaveCount(1);
  await expect(removed).toContainText("Исключено вами");
  await expect(removed.locator('[data-testid="item-line-total"]')).toHaveText("—");
  await expect(removed.getByTestId("removed-item-note")).toContainText("Вы исключили этот товар из заказа");
  await expect(removed.getByTestId("removed-item-note")).toContainText("не войдёт в счёт");
  await expect(removed.getByText("Предложено", { exact: true })).toHaveCount(0);
  await expect(removed.getByTestId("item-unit-price")).toHaveCount(0);
});

test("payment: renamed button, red warning about excluded items, then payment panel appears", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoDetail(page, "853932");
  await expect(page.locator("[data-testid=payment-panel]")).toHaveCount(0);

  await page.getByRole("button", { name: "Оплатить", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Оплата заявки № 853932");
  await expect(dialog).toContainText("Проверьте состав");
  await expect(dialog).toContainText("Сумма к оплате");
  await expect(dialog).not.toContainText("деньги не списываются");
  await expect(dialog).not.toContainText("учебном прототипе");
  await expect(dialog).not.toContainText("Статус оплаты станет");
  const warning = dialog.locator("[data-testid=pay-excluded]");
  await expect(warning).toBeVisible();
  await expect(warning).not.toContainText("Некоторые товары не вошли в счёт");
  await expect(warning).toContainText("Тройник DN160/110 45°");
  await expect(warning.locator("img")).toHaveCount(1);
  const warningStyle = await warning.evaluate((element) => {
    const style = getComputedStyle(element);
    return { width: style.borderTopWidth, style: style.borderTopStyle };
  });
  expect(warningStyle.style).toBe("solid");
  expect(parseFloat(warningStyle.width)).toBeGreaterThanOrEqual(2);

  await expect(page.getByRole("button", { name: "Подтвердить демо-оплату" })).toHaveCount(0);
  await page.getByRole("button", { name: "Подтвердить оплату", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(currentStatus(page)).toHaveText("Заказ в работе");
  await expect(page.locator("[data-testid=payment-panel]")).toContainText("Оплачено");
  await expect(page.getByRole("button", { name: "Редактировать" })).toHaveCount(0);
  await expect(page.locator("[data-testid=summary-amount]")).toHaveText("131 786 ₽");
});

test("clarification: disabled confirm with tooltip, live totals, delete variant and transition to sourcing", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoDetail(page, "853929");
  await expect(currentStatus(page)).toHaveText("Нужно уточнение");
  await expect(page.locator("[data-testid=order-progress]")).toHaveAttribute("data-tone", "warning");
  await expect(page.locator("[data-testid=next-step]")).toContainText("Уточните 2 позиции");
  await expect(page.locator("[data-testid=next-step]")).toContainText("Отвод DN110 45°");
  await expect(page.locator("[data-testid=next-step]")).toContainText("Отвод DN110 87°");
  await expect(page.locator("[data-testid=clarification-questions] li")).toHaveCount(2);
  await expect(page.locator("[data-testid=summary-amount]")).toHaveText("122 316 ₽");
  await expect(page.locator("[data-testid=download-link]")).toHaveCount(0);

  const attentionItems = page.locator('[data-testid=order-item][data-status="clarification"]');
  await expect(attentionItems).toHaveCount(2);
  await expect(page.locator("[data-testid=order-item]").first()).toHaveAttribute("data-status", "clarification");
  await expect(attentionItems.first().locator('[data-testid=clarification-option], [data-testid=clarification-remove]')).toHaveCount(4);
  await expect(attentionItems.first().locator("[data-testid=clarification-option]").first()).toContainText("/ шт.");
  await expect(attentionItems.first().locator("[data-testid=clarification-option]").first()).toContainText("за 12 шт.");
  await expect(page.locator('[data-testid=order-item][data-status="matched"]')).toHaveCount(7);

  const confirmButton = page.getByRole("button", { name: "Подтвердить", exact: true });
  await expect(confirmButton).toBeDisabled();
  await page.locator("[data-testid=confirm-trigger]").hover();
  await expect(page.getByRole("tooltip")).toContainText("оставшихся позиций: 2");

  const first = attentionItems.nth(0);
  const second = attentionItems.nth(1);
  await first.locator("[data-testid=clarification-option]").nth(1).click();
  await expect(page.locator("[data-testid=summary-amount]")).toHaveText("127 092 ₽");
  await expect(confirmButton).toBeDisabled();

  await second.locator("[data-testid=clarification-option]").nth(0).click();
  await expect(page.locator("[data-testid=summary-amount]")).toHaveText("131 642 ₽");
  await expect(confirmButton).toBeEnabled();

  await first.locator("[data-testid=clarification-remove]").click();
  await expect(page.locator("[data-testid=summary-amount]")).toHaveText("126 866 ₽");
  await expect(confirmButton).toBeEnabled();
  await expect(first.getByTestId("clarification-remove").getByRole("radio")).toBeChecked();

  await confirmButton.click();
  await expect(currentStatus(page)).toHaveText("Подбираем товары");
  await expect(page.getByRole("button", { name: "Подтвердить", exact: true })).toHaveCount(0);
  await expect(page.locator("[data-testid=summary-amount]")).toHaveText("126 866 ₽");
  await expect(page.locator("[data-testid=attention-group]")).toHaveCount(0);
  const removedAfterClarification = page.locator("#excluded-items [data-testid=order-item][data-status='removed']");
  await expect(removedAfterClarification).toHaveCount(1);
  await expect(removedAfterClarification.getByTestId("removed-item-note")).toBeVisible();
  await expect(removedAfterClarification.getByText("Предложено", { exact: true })).toHaveCount(0);
  await expect(page.locator("[data-testid=progress-revision]")).toContainText("редакция 1");
  await expect(page.locator("[data-testid=estimate-note]")).toContainText("Сумма предварительная");
  await expect(page.locator("[data-testid=invoice-pending]")).toContainText("Счёт появится");
  await expect(page.locator("[data-testid=download-link]")).toHaveCount(0);
  await expect(page.locator("[data-testid=payment-panel]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Оплатить", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Редактировать" })).toHaveCount(0);
  expect((await page.request.get("/api/orders/853929/invoice")).status()).toBe(404);
});

test("invoices: only available invoices are listed and an offer PDF downloads", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await page.goto("/invoices");
  await expect(page.locator('[data-testid=invoices-page][data-hydrated="true"]')).toBeVisible();
  await expect(page.locator("table tbody tr")).toHaveCount(15);
  await expect(page.locator("h1 .eyebrow")).toHaveCount(0);
  await expect(page.locator("h1 .lead")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Актуальные счета" })).toHaveCount(0);
  await expect(page.getByText("Актуальные редакции счетов по вашим заявкам", { exact: false })).toHaveCount(0);
  await expect(page.getByText("Документы", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Старая редакция уступает место новой после изменения заказа.", { exact: true })).toHaveCount(0);
  await expect(page.locator("table tbody tr").filter({ hasText: "DEMO-853933" })).toHaveCount(0);
  await expect(page.locator("table tbody tr").filter({ hasText: "DEMO-853929" })).toHaveCount(0);

  const row = page.locator("table tbody tr").filter({ hasText: "DEMO-853932" });
  await expect(row).toContainText("Первичный счёт");
  await expect(row).toContainText("№ 853932");
  await expect(row).toContainText("131 786 ₽");
  await expect(row).toContainText("Не оплачено");

  const [download] = await Promise.all([page.waitForEvent("download"), row.getByRole("link", { name: /Скачать счёт/ }).click()]);
  expect(download.suggestedFilename()).toBe("invoice-DEMO-853932-r0.pdf");
  const path = await download.path();
  expect(path).toBeTruthy();
  expect((await readFile(path as string)).subarray(0, 5).toString()).toBe("%PDF-");

  await row.getByRole("link", { name: "№ 853932", exact: true }).click();
  await expect(page).toHaveURL(/\/orders\/853932$/);
  await expect(page.locator('[data-testid=order-page][data-hydrated="true"]')).toBeVisible();
  await expect(currentStatus(page)).toHaveText("Предложение готово");
});

test("reset demo data from the user menu restores the original orders", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoDetail(page, "853932");
  await page.getByRole("button", { name: "Редактировать" }).first().click();
  await page.getByRole("spinbutton", { name: /^Количество позиции/ }).first().fill("10");
  await page.getByRole("button", { name: "Сохранить изменения" }).click();
  await expect(currentStatus(page)).toHaveText("Подбираем товары");

  await page.getByRole("button", { name: /Текущий пользователь: ООО Учебный покупатель/ }).click();
  await page.getByRole("button", { name: "Сбросить демо-данные" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Все изменения, выбранные варианты и новые редакции счетов");
  await expect(page.getByRole("heading", { name: "Сбросить демо-данные?" })).toBeVisible();
  await page.getByRole("button", { name: "Сбросить", exact: true }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('[data-testid=orders-page][data-hydrated="true"]')).toBeVisible();
  await expect(page.locator("[data-testid=order-card]")).toHaveCount(8);
  const restored = card(page, "853932");
  await expect(restored.locator("[data-testid=status-badge]")).toContainText("Предложение готово");
  await expect(restored.locator("[data-testid=order-card-amount]")).toHaveText("131 786 ₽");
  await expect(page.getByText("Демо-данные сброшены", { exact: true })).toBeVisible();
});

test("cancel order: action before shipping, confirmation, and cancelled result", async ({ page, consoleErrors }) => {
  void consoleErrors;
  for (const number of ["853933", "853929", "853932", "853931", "853928"]) {
    await gotoDetail(page, number);
    await expect(page.getByTestId("cancel-order-button")).toBeVisible();
  }
  for (const number of ["853930", "853927", "853926"]) {
    await gotoDetail(page, number);
    await expect(page.getByTestId("cancel-order-button")).toHaveCount(0);
  }

  await gotoDetail(page, "853932");
  await page.getByTestId("cancel-order-button").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Отменить заказ № 853932?");
  await expect(dialog).toContainText("Это действие нельзя отменить.");
  await expect(dialog).toContainText("Сформированный счёт останется доступен для скачивания.");
  await dialog.getByRole("button", { name: "Не отменять" }).click();
  await expect(dialog).toBeHidden();
  await expect(currentStatus(page)).toHaveText("Предложение готово");

  await page.getByTestId("cancel-order-button").click();
  await dialog.getByRole("button", { name: "Отменить заказ", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId("order-progress")).toContainText("Заявка отменена");
  await expect(page.getByTestId("order-progress")).toHaveAttribute("data-tone", "neutral");
  await expect(page.getByTestId("cancel-order-button")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Оплатить", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Редактировать" })).toHaveCount(0);
  await expect(page.getByTestId("download-link")).toHaveCount(1);
  await expect(page.getByTestId("payment-panel")).toHaveCount(0);

  await gotoDetail(page, "853928");
  await page.getByTestId("cancel-order-button").click();
  await expect(dialog).toContainText("Заказ оплачен. Возврат будет оформлен автоматически.");
  await dialog.getByRole("button", { name: "Отменить заказ", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId("order-progress")).toContainText("Заявка отменена");
  await expect(page.getByTestId("payment-panel")).toContainText("Возврат");
  await expect(page.getByTestId("cancel-order-button")).toHaveCount(0);

  await page.getByRole("link", { name: "Все заказы" }).click();
  await expect(page.locator('[data-testid=orders-page][data-hydrated="true"]')).toBeVisible();
  await expect(card(page, "853932").getByTestId("status-badge")).toContainText("Отменено");
});

test.describe("mobile 390px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("list, filter popover, bottom navigation, detail and edit sheet fit the phone", async ({ page, consoleErrors }) => {
    void consoleErrors;
    await gotoList(page);
    await expect(page.locator("[data-testid=order-card]")).toHaveCount(8);
    await expectStatusBadgesFitTopRight(page);
    for (const node of await page.locator("[data-testid=order-card]").all()) {
      await expect(node.locator("[data-testid=order-card-thumb] img")).toHaveCount(5);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect(page.locator("[data-testid=cabinet-sidebar]")).toHaveCSS("position", "fixed");
    await expect(page.getByRole("navigation", { name: "Разделы кабинета" }).getByRole("link")).toHaveCount(2);

    await openStatusPopover(page);
    await page.keyboard.press("Escape");

    await gotoDetail(page, "853932");
    await expect(page.locator("[data-testid=order-progress]")).toBeVisible();
    await expect(page.locator("[data-testid=requisites]")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    const firstItem = page.locator("[data-testid=order-item]").first();
    const itemBox = await firstItem.boundingBox();
    const thumbBox = await firstItem.getByTestId("item-thumb").boundingBox();
    const badgeBox = await firstItem.getByTestId("item-status").boundingBox();
    const amountBox = await firstItem.getByTestId("item-amount").boundingBox();
    const nameBox = await firstItem.getByTestId("item-name").boundingBox();
    expect(itemBox && thumbBox && badgeBox && amountBox && nameBox).toBeTruthy();
    expect(amountBox!.x).toBeGreaterThan(thumbBox!.x + thumbBox!.width);
    expect(badgeBox!.y + badgeBox!.height).toBeLessThanOrEqual(amountBox!.y + 1);
    expect(badgeBox!.y - itemBox!.y).toBeLessThan(60);
    expect(itemBox!.x + itemBox!.width - (badgeBox!.x + badgeBox!.width)).toBeLessThan(40);
    const topRowBottom = Math.max(thumbBox!.y + thumbBox!.height, amountBox!.y + amountBox!.height);
    expect(nameBox!.y).toBeGreaterThanOrEqual(topRowBottom - 1);

    await page.getByRole("button", { name: "Редактировать" }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(page.locator("[data-testid=draft-row]")).toHaveCount(9);
    await expect
      .poll(async () => {
        const box = await dialog.boundingBox();
        return box ? Math.round(box.x + box.width) : 0;
      })
      .toBeLessThanOrEqual(390);
    const box = await dialog.boundingBox();
    expect(box?.x ?? 0).toBeGreaterThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: "test-results/mobile-edit-sheet.png", fullPage: false });

    await page.setViewportSize({ width: 320, height: 844 });
    await gotoList(page);
    await expectStatusBadgesFitTopRight(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await gotoDetail(page, "853929");
    await expect(currentStatus(page)).toHaveText("Нужно уточнение");
    const nextStep = page.getByTestId("next-step");
    const confirmButton = page.getByRole("button", { name: "Подтвердить", exact: true });
    await confirmButton.scrollIntoViewIfNeeded();
    const nextStepBox = await nextStep.boundingBox();
    const questionsBox = await page.getByTestId("clarification-questions").boundingBox();
    const confirmBox = await confirmButton.boundingBox();
    expect(nextStepBox && questionsBox && confirmBox).toBeTruthy();
    expect(confirmBox!.y).toBeGreaterThanOrEqual(questionsBox!.y + questionsBox!.height);
    expect(confirmBox!.x).toBeGreaterThanOrEqual(nextStepBox!.x);
    expect(confirmBox!.x + confirmBox!.width).toBeLessThanOrEqual(nextStepBox!.x + nextStepBox!.width + 0.5);
  });
});
