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

async function gotoReady(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.locator('.app-shell[data-hydrated="true"]')).toBeVisible();
}

async function openDemo(page: Page): Promise<void> {
  await page.locator(".demo-button:visible").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
}

async function chooseScenario(page: Page, title: string): Promise<void> {
  const exactTitle = new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);
  await page
    .locator(".demo-option")
    .filter({ has: page.locator(".demo-option__title", { hasText: exactTitle }) })
    .click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

async function downloadInvoice(page: Page) {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("a.download-link:visible").first().click(),
  ]);
  const path = await download.path();
  expect(path).toBeTruthy();
  return { download, bytes: await readFile(path as string) };
}

test("initial order: correct data, pending line, total and real PDF", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("h1")).toHaveText(/Заявка\s+№\s*853933/);
  await expect(page.locator("#status-title")).toHaveText("Подбираем товары");
  await expect(page.locator(".order-item")).toHaveCount(10);
  await expect(page.locator(".summary-amount")).toHaveText("131 786 ₽");
  await expect(page.locator(".summary-count")).toContainText("9 из 10");
  await expect(page.locator(".payment-panel")).toContainText("Не оплачено");
  await expect(page.locator(".estimate-note")).toContainText("Сумма предварительная");
  await expect(page.locator(".payer-card")).toContainText("ООО Учебный покупатель");
  await expect(page.locator(".payer-card")).toContainText("0000000000");

  const first = page.locator(".order-item").nth(0);
  await expect(first).toContainText("Труба НПВХ для наружной канализации SN4 Ду110, 3 м");
  await expect(first).toContainText("Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм");
  await expect(first).toContainText("DEMO-001");
  await expect(first).toContainText("2 038 ₽");
  await expect(first).toContainText("16 304 ₽");
  await expect(first).toContainText("2-3 рабочих дня после оплаты");

  const pending = page.locator(".order-item").nth(9);
  await expect(pending).toContainText("Ожидает подбора");
  await expect(pending).toContainText("Тройник DN160/110 45°");
  await expect(pending).toContainText("4 шт.");
  await expect(pending).toContainText("Цена появится после подбора");
  await expect(pending).toContainText("не включена в счёт и итог");
  await expect(pending).not.toContainText("0 ₽");
  await expect(pending.locator(".line-total")).toHaveText("—");

  const original = await readFile(SEED_PDF);
  const { download, bytes } = await downloadInvoice(page);
  expect(download.suggestedFilename()).toBe("invoice-demo.pdf");
  expect(bytes.equals(original)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("offer edit before payment recalculates total and reissues the invoice", async ({ page }) => {
  await gotoReady(page);
  await openDemo(page);
  await chooseScenario(page, "Предложение готово");

  await expect(page.locator("#status-title")).toHaveText("Предложение готово");
  await expect(page.locator(".payment-panel")).toContainText("Не оплачено");
  await expect(page.locator(".meta-chip--revised")).toHaveCount(0);
  await expect(page.locator(".order-item").nth(9)).toContainText("Не вошло в предложение");

  await page.getByRole("button", { name: "Изменить заказ" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator(".draft-row")).toHaveCount(9);
  await expect(page.getByRole("button", { name: "Сохранить изменения" })).toBeDisabled();

  const quantity = page.locator(".qty-input").first();
  await quantity.fill("10");
  await expect(page.locator(".edit-footer__totals")).toContainText("135 862 ₽");
  await expect(page.locator(".draft-row").first().locator(".draft-row__sum")).toHaveText("20 380 ₽");
  await page.getByRole("button", { name: "Сохранить изменения" }).click();

  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.locator(".summary-amount")).toHaveText("135 862 ₽");
  await expect(page.locator("#status-title")).toHaveText("Предложение готово");
  await expect(page.locator(".meta-chip--revised")).toContainText("редакция 1");
  await expect(page.locator(".order-item").first()).toContainText("20 380 ₽");

  const original = await readFile(SEED_PDF);
  const { download, bytes } = await downloadInvoice(page);
  expect(download.suggestedFilename()).toBe("invoice-DEMO-853933-r1.pdf");
  expect(bytes.equals(original)).toBe(false);
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");

  // The offer can be changed again until payment starts.
  await page.getByRole("button", { name: "Изменить заказ" }).first().click();
  await expect(page.locator(".draft-row")).toHaveCount(9);
  await expect(page.locator(".qty-input").first()).toHaveValue("10");
  await page.getByRole("button", { name: "Отмена" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.getByRole("button", { name: "Оплатить счёт (демо)" }).first().click();
  await expect(page.getByRole("dialog")).toContainText("деньги не списываются");
  await page.getByRole("button", { name: "Подтвердить демо-оплату" }).click();
  await expect(page.locator("#status-title")).toHaveText("Заказ в работе");
  await expect(page.locator(".payment-panel")).toContainText("Оплачено");
  await expect(page.getByRole("button", { name: "Изменить заказ" })).toHaveCount(0);
  await expect(page.locator(".summary-amount")).toHaveText("135 862 ₽");
});

test("removing and restoring a position changes counts and total", async ({ page }) => {
  await gotoReady(page);
  await openDemo(page);
  await chooseScenario(page, "Предложение готово");
  await page.getByRole("button", { name: "Изменить заказ" }).first().click();

  const firstRow = page.locator(".draft-row").first();
  await firstRow.getByRole("button", { name: "Убрать" }).click();
  await expect(firstRow).toContainText("Исключена из заказа");
  await expect(page.locator(".edit-footer__totals")).toContainText("115 482 ₽");
  await page.getByRole("button", { name: "Сохранить изменения" }).click();
  await expect(page.locator(".summary-amount")).toHaveText("115 482 ₽");
  await expect(page.locator(".summary-count")).toContainText("1 исключена вами");
  await expect(page.locator(".order-item").first()).toContainText("Исключено вами");
  await expect(page.locator(".order-item").first().locator(".line-total")).toHaveText("—");

  await page.getByRole("button", { name: "Изменить заказ" }).first().click();
  await page.locator(".draft-row").first().getByRole("button", { name: "Вернуть" }).click();
  await expect(page.locator(".edit-footer__totals")).toContainText("131 786 ₽");
  await page.getByRole("button", { name: "Сохранить изменения" }).click();
  await expect(page.locator(".summary-amount")).toHaveText("131 786 ₽");
  await expect(page.locator(".summary-count")).toContainText("9 позиций в предложении");
});

test("all demo scenarios render their customer-facing status", async ({ page }) => {
  await gotoReady(page);
  const scenarios: Array<[string, string]> = [
    ["Нужно уточнение", "Нужно ваше уточнение"],
    ["Предложение готово", "Предложение готово"],
    ["Платёж обрабатывается", "Предложение готово"],
    ["Заказ в работе", "Заказ в работе"],
    ["Отгружено", "Отгружено"],
    ["Завершено", "Завершено"],
    ["Отменено", "Заявка отменена"],
    ["Подбираем товары", "Подбираем товары"],
  ];

  for (const [option, title] of scenarios) {
    await openDemo(page);
    await chooseScenario(page, option);
    await expect(page.locator("#status-title")).toHaveText(title);
  }

  await openDemo(page);
  await chooseScenario(page, "Платёж обрабатывается");
  await expect(page.locator(".payment-panel")).toContainText("Платёж обрабатывается");
  await expect(page.getByRole("button", { name: "Изменить заказ" })).toHaveCount(0);
  await page.screenshot({ path: "test-results/payment-processing.png", fullPage: false });
});

test.describe("mobile 390px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("initial layout and edit sheet fit the phone viewport", async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator(".summary-amount")).toHaveText("131 786 ₽");
    await expect(page.locator(".order-item")).toHaveCount(10);
    await expect(page.locator(".order-item").nth(9)).toContainText("Ожидает подбора");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    const summaryTop = (await page.locator(".summary-card").boundingBox())?.y ?? 0;
    const itemsTop = (await page.locator("#items").boundingBox())?.y ?? 0;
    expect(summaryTop).toBeLessThan(itemsTop);

    await openDemo(page);
    await chooseScenario(page, "Предложение готово");
    await page.getByRole("button", { name: "Изменить заказ" }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    // Let the 200ms slide-in transition finish before measuring the drawer.
    await expect
      .poll(async () => {
        const box = await page.getByRole("dialog").boundingBox();
        return box ? Math.round(box.x + box.width) : 0;
      })
      .toBeLessThanOrEqual(390);
    const dialogBox = await page.getByRole("dialog").boundingBox();
    expect(dialogBox?.x ?? 0).toBeGreaterThanOrEqual(0);
    await expect(page.locator(".draft-row")).toHaveCount(9);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: "test-results/mobile-edit-sheet.png", fullPage: false });
  });
});