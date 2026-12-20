import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL || "http://127.0.0.1:3000";
const outputDir = fileURLToPath(new URL("../../docs/screenshots/", import.meta.url));
await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch();

async function ready(page, selector) {
  await page.locator(selector).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
}

const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const page = await desktop.newPage();

await page.goto(baseURL + "/");
await ready(page, '[data-testid=orders-page][data-hydrated="true"]');
await page.screenshot({ path: outputDir + "desktop-orders.png" });

await page.goto(baseURL + "/orders/853932");
await ready(page, '[data-testid=order-page][data-hydrated="true"]');
await page.screenshot({ path: outputDir + "desktop-order.png" });

await page.getByRole("button", { name: "Оплатить", exact: true }).click();
await page.getByRole("dialog").waitFor();
await page.waitForTimeout(350);
await page.screenshot({ path: outputDir + "desktop-payment-warning.png" });
await page.getByRole("button", { name: "Отмена", exact: true }).click();
await page.getByRole("dialog").waitFor({ state: "hidden" });

await page.getByRole("button", { name: "Редактировать" }).first().click();
await page.getByRole("dialog").waitFor();
await page.waitForTimeout(350);
await page.screenshot({ path: outputDir + "desktop-edit.png" });

await page.getByRole("spinbutton", { name: /^Количество позиции/ }).first().fill("10");
await page.getByRole("button", { name: "Сохранить изменения" }).click();
await page.getByRole("dialog").waitFor({ state: "hidden" });
await page.waitForFunction(() =>
  Array.from(document.querySelectorAll('[data-testid=timeline-step][aria-current="step"] [data-testid=timeline-label]')).some((node) =>
    node.textContent?.includes("Подбираем товары"),
  ),
);
await page.waitForTimeout(5800);
await page.screenshot({ path: outputDir + "desktop-after-edit.png" });

await page.goto(baseURL + "/orders/853929");
await ready(page, '[data-testid=order-page][data-hydrated="true"]');
await page.screenshot({ path: outputDir + "desktop-clarification.png" });

await page.goto(baseURL + "/invoices");
await ready(page, '[data-testid=invoices-page][data-hydrated="true"]');
await page.screenshot({ path: outputDir + "desktop-invoices.png" });
await desktop.close();

const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const phone = await mobile.newPage();
await phone.goto(baseURL + "/");
await ready(phone, '[data-testid=orders-page][data-hydrated="true"]');
await phone.screenshot({ path: outputDir + "mobile-orders.png" });

await phone.goto(baseURL + "/orders/853932");
await ready(phone, '[data-testid=order-page][data-hydrated="true"]');
await phone.getByRole("button", { name: "Редактировать" }).first().click();
await phone.getByRole("dialog").waitFor();
await phone.waitForTimeout(350);
await phone.screenshot({ path: outputDir + "mobile-edit.png" });
await mobile.close();

await browser.close();
console.log("Saved screenshots to " + outputDir);