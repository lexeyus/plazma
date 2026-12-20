import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { test as base, expect, type Page } from "@playwright/test";

const SEED_PDF = resolve(process.cwd(), "../backend/app/seed/invoice-demo.pdf");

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
  await page.goto(`/orders/${number}`);
  await expect(page.locator('.order-page[data-hydrated="true"]')).toBeVisible();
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
  await expect(page).toHaveURL(new RegExp(`period=${previousYear}`));
  await expect(page.getByRole("button", { name: previousYear, exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  const hideSwitch = page.getByRole("switch", { name: "Скрыть отменённые" });
  await expect(hideSwitch).toHaveAttribute("aria-checked", "false");
  await hideSwitch.click();
  await expect(hideSwitch).toHaveAttribute("aria-checked", "true");
  await expect(cards).toHaveCount(3);
  await expect(page).toHaveURL(/hideCancelled=1/);

  await cards.first().locator(".order-card__link").click();
  await expect(page).toHaveURL(/\/orders\//);
  await page.goBack();
  await expect(page.locator('.orders-page[data-hydrated="true"]')).toBeVisible();
  await expect(page.getByRole("button", { name: previousYear, exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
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
  await expect(page.getByText("0000000000", { exact: true })).toBeVisible();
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
  await expect(page.locator("#status-title")).toHaveText("Подбираем товары");
  await expect(page.locator(".order-hero .status-badge")).toContainText("Подбираем товары");
  await expect(page.getByRole("navigation", { name: "Разделы кабинета" }).getByRole("link", { name: "Заказы" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  await page.getByRole("link", { name: "Все заказы" }).click();
  await expect(page.locator('.orders-page[data-hydrated="true"]')).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test("saving an offer edit returns the order to sourcing and refreshes the list", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoDetail(page, "853932");
  await expect(page.locator("#status-title")).toHaveText("Предложение готово");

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

  await expect(page.locator("#status-title")).toHaveText("Подбираем товары");
  await expect(page.locator(".order-hero")).toContainText("Изменения приняты");
  await expect(page.locator(".order-hero .status-badge")).toContainText("Подбираем товары");
  await expect(page.locator(".summary-amount")).toHaveText("135 862 ₽");
  await expect(page.locator(".estimate-note")).toContainText("Сумма предварительная");
  await expect(page.locator(".meta-chip--revised")).toContainText("редакция 1");
  await expect(page.getByRole("button", { name: "Редактировать" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Оплатить счёт (демо)" })).toHaveCount(0);

  const original = await readFile(SEED_PDF);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("a.download-link:visible").click(),
  ]);
  expect(download.suggestedFilename()).toBe("invoice-DEMO-853932-r1.pdf");
  const path = await download.path();
  expect(path).toBeTruthy();
  const revised = await readFile(path as string);
  expect(revised.subarray(0, 5).toString()).toBe("%PDF-");
  expect(revised.equals(original)).toBe(false);

  await page.getByRole("link", { name: "Все заказы" }).click();
  await expect(page.locator('.orders-page[data-hydrated="true"]')).toBeVisible();
  const editedCard = card(page, "853932");
  await expect(editedCard.locator(".status-badge")).toContainText("Подбираем товары");
  await expect(editedCard).toContainText("135 862 ₽");
  await expect(editedCard).not.toContainText("Предложение готово");
});

test("removing and restoring a line before saving works, then the edited order enters sourcing", async ({ page, consoleErrors }) => {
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
  await expect(page.locator("#status-title")).toHaveText("Подбираем товары");
  await expect(page.locator(".summary-amount")).toHaveText("115 482 ₽");
  await expect(page.locator(".summary-count")).toContainText("1 исключена вами");
  await expect(page.locator(".order-item").first()).toContainText("Исключено вами");
  await expect(page.locator(".order-item").first().locator(".line-total")).toHaveText("—");
});

test("demo payment still moves a ready offer into processing", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await gotoDetail(page, "853932");
  await expect(page.locator("#status-title")).toHaveText("Предложение готово");
  await page.getByRole("button", { name: "Оплатить счёт (демо)" }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("деньги не списываются");
  await page.getByRole("button", { name: "Подтвердить демо-оплату" }).click();
  await expect(dialog).toBeHidden();

  await expect(page.locator("#status-title")).toHaveText("Заказ в работе");
  await expect(page.locator(".payment-panel")).toContainText("Оплачено");
  await expect(page.getByRole("button", { name: "Редактировать" })).toHaveCount(0);
  await expect(page.locator(".summary-amount")).toHaveText("131 786 ₽");
  await expect(page.locator(".order-hero .status-badge")).toContainText("Заказ в работе");
});

test("invoices page lists current PDFs and downloads the supplied original", async ({ page, consoleErrors }) => {
  void consoleErrors;
  await page.goto("/invoices");
  await expect(page.locator('.invoices-page[data-hydrated="true"]')).toBeVisible();
  await expect(page.locator(".invoice-table tbody tr")).toHaveCount(18);

  const row = page.locator(".invoice-table tbody tr").filter({ hasText: "DEMO-853933" });
  await expect(row).toContainText("Первичный счёт");
  await expect(row).toContainText("№ 853933");
  await expect(row).toContainText("131 786 ₽");
  await expect(row).toContainText("Не оплачено");

  const [download] = await Promise.all([page.waitForEvent("download"), row.locator(".invoice-download").click()]);
  expect(download.suggestedFilename()).toBe("invoice-demo.pdf");
  const path = await download.path();
  expect(path).toBeTruthy();
  expect((await readFile(path as string)).equals(await readFile(SEED_PDF))).toBe(true);

  await row.getByRole("link", { name: "№ 853933", exact: true }).click();
  await expect(page).toHaveURL(/\/orders\/853933$/);
  await expect(page.locator('.order-page[data-hydrated="true"]')).toBeVisible();
  await expect(page.locator("#status-title")).toHaveText("Подбираем товары");
});

test.describe("mobile 390px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("list, filter popover, bottom navigation and edit sheet fit the phone", async ({ page, consoleErrors }) => {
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
    const popupBox = await page.getByRole("checkbox", { name: /Отгружено/ }).locator("xpath=ancestor::*[@data-reka-popper-content-wrapper]").boundingBox();
    if (popupBox) {
      expect(popupBox.x).toBeGreaterThanOrEqual(0);
      expect(popupBox.x + popupBox.width).toBeLessThanOrEqual(390);
    }
    await page.keyboard.press("Escape");

    await gotoDetail(page, "853932");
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
