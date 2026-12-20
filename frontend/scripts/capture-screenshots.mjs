import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL || "http://127.0.0.1:3000";
const outputDir = fileURLToPath(new URL("../../docs/screenshots/", import.meta.url));
await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch();

const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const page = await desktop.newPage();
await page.goto(baseURL);
await page.locator('.app-shell[data-hydrated="true"]').waitFor();
await page.screenshot({ path: `${outputDir}desktop-initial.png` });

await page.locator(".demo-button:visible").first().click();
await page.locator(".demo-option").filter({ has: page.locator(".demo-option__title", { hasText: /^Предложение готово$/ }) }).click();
await page.locator("#status-title").filter({ hasText: "Предложение готово" }).waitFor();
await page.getByRole("button", { name: "Изменить заказ" }).first().click();
await page.locator(".draft-row").first().waitFor();
await page.waitForTimeout(350);
await page.screenshot({ path: `${outputDir}desktop-edit.png` });
await desktop.close();

const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const phone = await mobile.newPage();
await phone.goto(baseURL);
await phone.locator('.app-shell[data-hydrated="true"]').waitFor();
await phone.screenshot({ path: `${outputDir}mobile-initial.png` });
await mobile.close();

await browser.close();
console.log(`Saved screenshots to ${outputDir}`);
