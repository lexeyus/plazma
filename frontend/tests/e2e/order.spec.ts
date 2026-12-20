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
  await expect(page.locator('.orders-page[data-hydrated="true"]')).toBeVisible();
}

async function gotoDetail(page: Page, number = "853933"): Promise<void> {
  await page.goto("/orders/" + number);
  await expect(page.locator('.order-page[data-hydrated="true"]')).toBeVisible();
}

function currentStatus(page: Page) {
  return page.locator('.timeline__step[aria-current="step"] .timeline__label');
}

function card(page: Page, number: string) {
  return page
    .locator(".order-card")
    .filter({ has: page.locator(".order-card__number", { hasText: number }) });
}

async function openStatusPopover(page: Page): Promise<void> {
  await page.getByTestId("status-filter-button").click();
  await expect(page.getByRole("checkbox", { name: /Отгружено/ })).toBeVisible();
}

test("orders landing: eight states, five photos and animated status glyphs", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoList(page);

  await expect(page.locator("h1")).toHaveText("Заказы");
  await expect(page.locator(".order-card")).toHaveCount(8);
  await expect(page.locator(".order-filters__summary")).toContainText("Показано 8 из 18");
  await expect(page.locator(".order-card").first()).toContainText("№ 853933");
  await expect(page.locator(".orders-heading .eyebrow")).toHaveCount(0);
  await expect(page.locator(".orders-heading")).not.toContainText("Кабинет покупателя");
  await expect(page.locator(".orders-heading")).not.toContainText("Следите за подбором товаров");

  const states = await page
    .locator(".order-card .status-badge")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-state")).sort());
  expect(states).toEqual(RECENT_STATES);

  for (const node of await page.locator(".order-card").all()) {
    await expect(node.locator(".order-card__thumb img")).toHaveCount(5);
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

  await expect(page.locator(".site-header nav")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Демо-состояния" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Состав заявки" })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Разделы кабинета" }).getByRole("link")).toHaveCount(2);

  await expect(card(page, "853932").locator(".order-card__count")).toHaveText("9/10 товаров обработано");
  await expect(card(page, "853931").locator(".order-card__count")).toHaveText("9/10 товаров обработано");
  await expect(card(page, "853928").locator(".order-card__count")).toHaveText("9 товаров обработано");
  await expect(card(page, "853929").locator(".order-card__count")).toHaveText("7/10 товаров обработано");
});

test("filters: status popover, periods, hidden cancelled and URL restoration", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoList(page);
  const cards = page.locator(".order-card");
  const previousYear = String(new Date().getFullYear() - 1);

  await openStatusPopover(page);
  await expect(page.getByRole("checkbox")).toHaveCount(8);
  await page.getByRole("checkbox", { name: /Отгружено/ }).click();
  await page.getByRole("button", { name: "Готово", exact: true }).click();
  await expect(cards).toHaveCount(1);
  await expect(page.getByTestId("status-filter-button")).toContainText("Статус: Отгружено");
  await expect(page).toHaveURL(/status=shipped/);

  await page.locator(".order-filters__reset").click();
  await expect(cards).toHaveCount(8);
  await openStatusPopover(page);
  await page.getByRole("checkbox", { name: /Подбираем товары/ }).click();
  await page.getByRole("checkbox", { name: /Отгружено/ }).click();
  await page.getByRole("button", { name: "Готово", exact: true }).click();
  await expect(cards).toHaveCount(2);
  await page.locator(".order-filters__reset").click();

  await page.getByRole("button", { name: previousYear, exact: true }).click();
  await expect(cards).toHaveCount(4);
  await expect(page).toHaveURL(new RegExp("period=" + previousYear));
  const hideSwitch = page.getByRole("switch", { name: "Скрыть отменённые" });
  await expect(hideSwitch).toHaveAttribute("aria-checked", "false");
  await hideSwitch.click();
  await expect(cards).toHaveCount(3);

  await cards.first().locator(".order-card__link").click();
  await expect(page).toHaveURL(/\/orders\//);
  await page.goBack();
  await expect(page.locator('.orders-page[data-hydrated="true"]')).toBeVisible();
  await expect(page.getByRole("button", { name: previousYear, exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(cards).toHaveCount(3);

  await page.locator(".order-filters__reset").click();
  await openStatusPopover(page);
  await page.getByRole("checkbox", { name: /Отменено/ }).click();
  await page.getByRole("button", { name: "Готово", exact: true }).click();
  await expect(cards).toHaveCount(1);
  await page.getByRole("switch", { name: "Скрыть отменённые" }).click();
  await expect(cards).toHaveCount(0);
  await expect(page.locator(".empty-state")).toContainText("По выбранным фильтрам заявок нет");
  await page.locator(".empty-state").getByRole("button", { name: "Сбросить фильтры" }).click();
  await expect(cards).toHaveCount(8);
});

test("header user button, sidebar and invoices navigation", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoList(page);
  const sideNav = page.getByRole("navigation", { name: "Разделы кабинета" });
  await expect(sideNav.getByRole("link", { name: "Заказы" })).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".site-header nav")).toHaveCount(0);

  const userButton = page.getByRole("button", { name: /Текущий пользователь: ООО Учебный покупатель/ });
  await expect(userButton).toBeVisible();
  await userButton.click();
  await expect(page.getByText("Учебный профиль", { exact: true })).toBeVisible();
  await expect(page.getByText("buyer@example.com", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Сбросить демо-данные" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("buyer@example.com", { exact: true })).toHaveCount(0);

  await sideNav.getByRole("link", { name: "Счета" }).click();
  await expect(page.locator('.invoices-page[data-hydrated="true"]')).toBeVisible();
  await expect(page.getByRole("heading", { name: "Счета", level: 1 })).toBeVisible();
  await expect(sideNav.getByRole("link", { name: "Счета" })).toHaveAttribute("aria-current", "page");
});

test("order card opens the detail and the back link returns to the list", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoList(page);
  await page.getByRole("link", { name: /Открыть заявку № 853933/ }).click();
  await expect(page).toHaveURL(/\/orders\/853933$/);
  await expect(page.locator('.order-page[data-hydrated="true"]')).toBeVisible();
  await expect(currentStatus(page)).toHaveText("Подбираем товары");
  await expect(page.getByRole("navigation", { name: "Разделы кабинета" }).getByRole("link", { name: "Заказы" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await page.getByRole("link", { name: "Все заказы" }).click();
  await expect(page.locator('.orders-page[data-hydrated="true"]')).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test("offer detail: cleaned header, merged progress card, compact requisites and single price heading", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoDetail(page, "853932");

  await expect(page.locator(".order-hero, .payer-card, #status-title")).toHaveCount(0);
  await expect(page.locator(".page-heading .eyebrow")).toHaveCount(0);
  await expect(page.getByText("Учебные данные", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Здесь видно, что уже сделано, что происходит сейчас и что будет дальше.", { exact: true })).toHaveCount(0);

  const requisites = page.locator(".page-heading .requisites");
  await expect(requisites).toContainText("ООО Учебный покупатель");
  await expect(requisites).toContainText("0000000000");
  await expect(requisites).toContainText("buyer@example.com");
  await expect(requisites).toContainText("Учебный адрес, дом 0");

  await expect(page.locator(".order-progress")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ход обработки", level: 2 })).toBeVisible();
  await expect(page.locator(".order-progress")).not.toContainText("Как проходит заявка");
  await expect(page.locator(".order-progress")).not.toContainText("Оплата учитывается отдельно");
  await expect(page.locator(".timeline__now")).toHaveCount(0);
  await expect(currentStatus(page)).toHaveText("Предложение готово");
  await expect(page.locator(".progress-metric__value")).toContainText("9");
  await expect(page.locator(".progress-metric__value")).toContainText("10");
  await expect(page.locator(".progress-metric__label")).toHaveText("позиций обработано");
  await expect(page.locator(".order-progress")).not.toContainText("Подбор");
  await expect(page.locator(".next-step__icon")).toHaveAttribute("data-state", "offer_ready");
  await expect(page.locator(".order-progress__title")).toHaveText("Ход обработки");

  await expect(page.locator(".summary-title")).toHaveText("Сумма заявки");
  await expect(page.locator(".summary-card h2")).toHaveCount(1);
  await expect(page.locator(".summary-count")).toHaveCount(0);
  await expect(page.locator(".summary-card")).not.toContainText("9 из 10");
  await expect(page.locator(".summary-card")).not.toContainText("Учебный документ");
  await expect(page.locator(".payment-panel")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Оплатить", exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: /Оплатить счёт/ })).toHaveCount(0);
  await expect(page.locator("a.download-link")).toHaveCount(1);
  await expect(page.locator(".order-item__index")).toHaveCount(0);
  const firstItem = page.locator(".order-item").first();
  await expect(firstItem.locator(".order-item__thumb")).toBeVisible();
  await expect(firstItem.locator(".item-request__qty")).toHaveText("8 шт.");
  await expect(firstItem.locator(".item-request__topline .order-item__status")).toContainText("Подобрано");
  const itemBox = await firstItem.boundingBox();
  const badgeBox = await firstItem.locator(".order-item__status").boundingBox();
  const qtyBox = await firstItem.locator(".item-request__qty").boundingBox();
  const nameBox = await firstItem.locator(".item-request__name-row .item-name").boundingBox();
  expect(itemBox && badgeBox && qtyBox && nameBox).toBeTruthy();
  expect(Math.abs((badgeBox!.x + badgeBox!.width) - (itemBox!.x + itemBox!.width))).toBeLessThan(40);
  expect(badgeBox!.y - itemBox!.y).toBeLessThan(45);
  expect(qtyBox!.x).toBeGreaterThan(itemBox!.x + itemBox!.width / 2);
  expect(qtyBox!.y - nameBox!.y).toBeGreaterThanOrEqual(-2);
  expect(qtyBox!.y - nameBox!.y).toBeLessThan(12);
  await expect(firstItem.locator(".item-offer__unit-price")).toContainText("2 038 ₽ / шт.");

  const excludedLink = page.locator(".excluded-link");
  await expect(excludedLink).toContainText("1 не вошла в предложение");
  await excludedLink.click();
  await expect(page).toHaveURL(/#excluded-items$/);
  await expect(page.locator("#excluded-items")).toBeInViewport();
  await expect(page.locator("#excluded-items .order-item")).toHaveCount(1);

  await gotoDetail(page, "853933");
  await expect(page.locator("a.download-link")).toHaveCount(0);
  await expect(page.locator(".invoice-pending")).toContainText("Счёт появится");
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
  await expect(page.locator(".draft-row")).toHaveCount(9);
  await expect(page.getByRole("button", { name: "Сохранить изменения" })).toBeDisabled();

  await page.locator(".qty-input").first().fill("10");
  await expect(page.locator(".edit-footer__totals")).toContainText("135 862 ₽");
  await page.getByRole("button", { name: "Сохранить изменения" }).click();
  await expect(dialog).toBeHidden();

  await expect(currentStatus(page)).toHaveText("Подбираем товары");
  await expect(page.locator(".order-progress__revised")).toContainText("редакция 1");
  await expect(page.locator(".summary-amount")).toHaveText("135 862 ₽");
  await expect(page.locator(".estimate-note")).toContainText("Сумма предварительная");
  await expect(page.locator("a.download-link")).toHaveCount(0);
  await expect(page.locator(".invoice-pending")).toContainText("Счёт появится");
  await expect(page.getByRole("button", { name: "Редактировать" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Оплатить" })).toHaveCount(0);

  await page.getByRole("link", { name: "Все заказы" }).click();
  await expect(page.locator('.orders-page[data-hydrated="true"]')).toBeVisible();
  const editedCard = card(page, "853932");
  await expect(editedCard.locator(".status-badge")).toContainText("Подбираем товары");
  await expect(editedCard).toContainText("135 862 ₽");
  await expect(editedCard).not.toContainText("Предложение готово");
});

test("removing a line before saving moves it to excluded and returns to sourcing", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoDetail(page, "853932");
  await page.getByRole("button", { name: "Редактировать" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();

  const firstRow = page.locator(".draft-row").first();
  await firstRow.getByRole("button", { name: "Убрать" }).click();
  await expect(firstRow).toContainText("Исключена из заказа");
  await expect(page.locator(".edit-footer__totals")).toContainText("115 482 ₽");
  await firstRow.getByRole("button", { name: "Вернуть" }).click();
  await expect(page.locator(".edit-footer__totals")).toContainText("131 786 ₽");
  await expect(page.getByRole("button", { name: "Сохранить изменения" })).toBeDisabled();

  await firstRow.getByRole("button", { name: "Убрать" }).click();
  await page.getByRole("button", { name: "Сохранить изменения" }).click();
  await expect(currentStatus(page)).toHaveText("Подбираем товары");
  await expect(page.locator(".summary-amount")).toHaveText("115 482 ₽");
  await expect(page.locator(".excluded-link")).toContainText("1 исключена вами");
  const removed = page.locator('#excluded-items .order-item[data-status="removed"]');
  await expect(removed).toHaveCount(1);
  await expect(removed).toContainText("Исключено вами");
  await expect(removed.locator(".line-total")).toHaveText("—");
});

test("payment: renamed button, red warning about excluded items, then payment panel appears", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoDetail(page, "853932");
  await expect(page.locator(".payment-panel")).toHaveCount(0);

  await page.getByRole("button", { name: "Оплатить", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Оплата заявки № 853932");
  await expect(dialog).toContainText("Проверьте состав");
  await expect(dialog).toContainText("Сумма к оплате");
  await expect(dialog).not.toContainText("деньги не списываются");
  await expect(dialog).not.toContainText("учебном прототипе");
  await expect(dialog).not.toContainText("Статус оплаты станет");
  const warning = dialog.locator(".pay-excluded");
  await expect(warning).toBeVisible();
  await expect(warning).not.toContainText("Некоторые товары не вошли в счёт");
  await expect(warning).toContainText("Тройник DN160/110 45°");
  await expect(warning.locator(".pay-excluded__thumb img")).toHaveCount(1);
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
  await expect(page.locator(".payment-panel")).toContainText("Оплачено");
  await expect(page.getByRole("button", { name: "Редактировать" })).toHaveCount(0);
  await expect(page.locator(".summary-amount")).toHaveText("131 786 ₽");
});

test("clarification: disabled confirm with tooltip, live totals, delete variant and transition to offer", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoDetail(page, "853929");
  await expect(currentStatus(page)).toHaveText("Нужно уточнение");
  await expect(page.locator(".order-progress")).toHaveAttribute("data-tone", "warning");
  await expect(page.locator(".next-step")).toContainText("Уточните 2 позиции");
  await expect(page.locator(".next-step")).toContainText("Отвод DN110 45°");
  await expect(page.locator(".next-step")).toContainText("Отвод DN110 87°");
  await expect(page.locator(".clarification-questions li")).toHaveCount(2);
  await expect(page.locator(".summary-amount")).toHaveText("122 316 ₽");
  await expect(page.locator("a.download-link")).toHaveCount(0);

  const attentionItems = page.locator(".items-group--attention .order-item");
  await expect(attentionItems).toHaveCount(2);
  await expect(page.locator(".order-item").first()).toHaveAttribute("data-status", "clarification");
  await expect(attentionItems.first().locator(".clarification-option")).toHaveCount(4);
  await expect(attentionItems.first().locator(".clarification-option").first()).toContainText("/ шт.");
  await expect(attentionItems.first().locator(".clarification-option").first()).toContainText("за 12 шт.");
  await expect(page.locator('.order-item[data-status="matched"]')).toHaveCount(7);

  const confirmButton = page.getByRole("button", { name: "Подтвердить", exact: true });
  await expect(confirmButton).toBeDisabled();
  await page.locator(".confirm-trigger").hover();
  await expect(page.getByRole("tooltip")).toContainText("оставшихся позиций: 2");

  const first = attentionItems.nth(0);
  const second = attentionItems.nth(1);
  await first.locator(".clarification-option").nth(1).click();
  await expect(page.locator(".summary-amount")).toHaveText("127 092 ₽");
  await expect(confirmButton).toBeDisabled();

  await second.locator(".clarification-option").nth(0).click();
  await expect(page.locator(".summary-amount")).toHaveText("131 642 ₽");
  await expect(confirmButton).toBeEnabled();

  await first.locator(".clarification-option--remove").click();
  await expect(page.locator(".summary-amount")).toHaveText("126 866 ₽");
  await expect(confirmButton).toBeEnabled();
  await expect(first.locator(".clarification-option--remove")).toHaveClass(/is-selected/);

  await confirmButton.click();
  await expect(currentStatus(page)).toHaveText("Предложение готово");
  await expect(page.getByRole("button", { name: "Подтвердить", exact: true })).toHaveCount(0);
  await expect(page.locator(".summary-amount")).toHaveText("126 866 ₽");
  await expect(page.locator(".items-group--attention")).toHaveCount(0);
  await expect(page.locator("#excluded-items .order-item[data-status='removed']")).toHaveCount(1);
  await expect(page.locator("a.download-link")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Оплатить", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Редактировать" })).toBeVisible();
});

test("invoices: only available invoices are listed and an offer PDF downloads", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await page.goto("/invoices");
  await expect(page.locator('.invoices-page[data-hydrated="true"]')).toBeVisible();
  await expect(page.locator(".invoice-table tbody tr")).toHaveCount(15);
  await expect(page.locator(".invoices-heading .eyebrow")).toHaveCount(0);
  await expect(page.locator(".invoices-heading__lead")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Актуальные счета" })).toHaveCount(0);
  await expect(page.getByText("Актуальные редакции счетов по вашим заявкам", { exact: false })).toHaveCount(0);
  await expect(page.getByText("Документы", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Старая редакция уступает место новой после изменения заказа.", { exact: true })).toHaveCount(0);
  await expect(page.locator(".invoice-table tbody tr").filter({ hasText: "DEMO-853933" })).toHaveCount(0);
  await expect(page.locator(".invoice-table tbody tr").filter({ hasText: "DEMO-853929" })).toHaveCount(0);

  const row = page.locator(".invoice-table tbody tr").filter({ hasText: "DEMO-853932" });
  await expect(row).toContainText("Первичный счёт");
  await expect(row).toContainText("№ 853932");
  await expect(row).toContainText("131 786 ₽");
  await expect(row).toContainText("Не оплачено");

  const [download] = await Promise.all([page.waitForEvent("download"), row.locator(".invoice-download").click()]);
  expect(download.suggestedFilename()).toBe("invoice-DEMO-853932-r0.pdf");
  const path = await download.path();
  expect(path).toBeTruthy();
  expect((await readFile(path as string)).subarray(0, 5).toString()).toBe("%PDF-");

  await row.getByRole("link", { name: "№ 853932", exact: true }).click();
  await expect(page).toHaveURL(/\/orders\/853932$/);
  await expect(page.locator('.order-page[data-hydrated="true"]')).toBeVisible();
  await expect(currentStatus(page)).toHaveText("Предложение готово");
});

test("reset demo data from the user menu restores the original orders", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoDetail(page, "853932");
  await page.getByRole("button", { name: "Редактировать" }).first().click();
  await page.locator(".qty-input").first().fill("10");
  await page.getByRole("button", { name: "Сохранить изменения" }).click();
  await expect(currentStatus(page)).toHaveText("Подбираем товары");

  await page.getByRole("button", { name: /Текущий пользователь: ООО Учебный покупатель/ }).click();
  await page.getByRole("button", { name: "Сбросить демо-данные" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Все изменения, выбранные варианты и новые редакции счетов");
  await expect(page.getByRole("heading", { name: "Сбросить демо-данные?" })).toBeVisible();
  await page.getByRole("button", { name: "Сбросить", exact: true }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('.orders-page[data-hydrated="true"]')).toBeVisible();
  await expect(page.locator(".order-card")).toHaveCount(8);
  const restored = card(page, "853932");
  await expect(restored.locator(".status-badge")).toContainText("Предложение готово");
  await expect(restored.locator(".order-card__amount")).toHaveText("131 786 ₽");
  await expect(page.getByText("Демо-данные сброшены", { exact: true })).toBeVisible();
});

test.describe("mobile 390px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("list, filter popover, bottom navigation, detail and edit sheet fit the phone", async ({ page, consoleErrors }) => {
    void consoleErrors;
    await gotoList(page);
    await expect(page.locator(".order-card")).toHaveCount(8);
    for (const node of await page.locator(".order-card").all()) {
      await expect(node.locator(".order-card__thumb img")).toHaveCount(5);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect(page.locator(".cabinet-sidebar")).toHaveCSS("position", "fixed");
    await expect(page.getByRole("navigation", { name: "Разделы кабинета" }).getByRole("link")).toHaveCount(2);

    await openStatusPopover(page);
    await page.keyboard.press("Escape");

    await gotoDetail(page, "853932");
    await expect(page.locator(".order-progress")).toBeVisible();
    await expect(page.locator(".requisites")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("button", { name: "Редактировать" }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(page.locator(".draft-row")).toHaveCount(9);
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
  });
});
