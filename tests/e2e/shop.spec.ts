import { expect, test } from "@playwright/test";
import { placeOrder } from "./support";

test("a guest can buy, see the order and track it", async ({ page }) => {
  const id = await placeOrder(page, "guest@example.test"); await expect(page.getByText("GH₵440")).toBeVisible(); // 380 plus 60 delivery outside Accra
  await expect(page.getByRole("button", { name: "Shopping bag, 0 items" })).toBeVisible();
  await page.goto("/track-order"); await page.getByLabel("Order number").fill(id); await page.getByLabel("Email").fill("wrong@example.test"); await page.getByRole("button", { name: "Track", exact: true }).click(); await expect(page.getByRole("alert").filter({ hasText: "could not find" })).toBeVisible();
  await page.getByLabel("Email").fill("guest@example.test"); await page.getByRole("button", { name: "Track", exact: true }).click(); await expect(page.getByRole("heading", { name: id })).toBeVisible();
});
test("checkout explains what is missing and refuses an expired code", async ({ page }) => {
  await page.goto("/product/box-tee"); await page.locator('.pdp-buy .size:not([aria-disabled="true"])').first().click(); await page.getByRole("button", { name: "Buy now" }).click();
  await page.getByRole("button", { name: /Place test order/ }).click(); await expect(page.locator("#checkout .form-error")).toHaveCount(7); await expect(page.getByLabel("Email")).toBeFocused();
  await page.getByLabel("Discount code").fill("summer25"); await page.getByRole("button", { name: "Apply" }).click(); await expect(page.getByText("That code has expired.")).toBeVisible();
  await page.getByLabel("Discount code").fill("forma10"); await page.getByRole("button", { name: "Apply" }).click(); await expect(page.getByText("Code FORMA10 applied")).toBeVisible(); await expect(page.getByLabel("Order summary")).toContainText("−GH₵24");
});
test("filters combine, live in the address and survive a reload", async ({ page }) => {
  await page.goto("/clothing"); await page.getByRole("button", { name: "Filter" }).click(); const panel = page.getByRole("dialog", { name: "Filter" });
  // every choice needs its own space inside the panel, not just a working checkbox
  const spots = await panel.getByRole("checkbox").evaluateAll((all) => all.map((x) => { const r = x.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)}`; })); expect(new Set(spots).size).toBe(spots.length);
  expect(await panel.locator(".drawer-body").evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
  await panel.getByLabel("Jeans").check(); await panel.getByLabel("Black").check(); await panel.getByRole("button", { name: "Show 1" }).click(); await expect(page.locator(".card")).toHaveCount(1); await expect(page).toHaveURL(/type=jeans&colour=Black/); await page.reload(); await expect(page.locator(".card h3")).toHaveText("Fade Jeans");
});
test("search suggests, moves by keyboard and handles nothing found", async ({ page }) => {
  await page.goto("/"); await page.getByRole("button", { name: "Search" }).click(); const box = page.getByRole("combobox", { name: "Search products" }); await expect(box).toBeFocused();
  await box.fill("qqqq"); await expect(page.getByText(/Nothing matches/)).toBeVisible(); await box.fill("bomber"); await expect(page.getByRole("listbox", { name: "Products" }).getByRole("option")).toHaveCount(1); await box.press("ArrowDown"); await box.press("Enter"); await expect(page).toHaveURL(/product\/cropped-bomber/);
});
test("an account keeps its order history", async ({ page }) => {
  const email = `kofi${Date.now()}@example.test`; await page.goto("/register"); await page.getByLabel("Full name").fill("Kofi Test"); await page.getByLabel("Email").fill(email); await page.getByLabel("Password").fill("test-password-1"); await page.getByRole("button", { name: "Create account" }).click(); await expect(page.getByRole("heading", { name: "Hello, Kofi." })).toBeVisible();
  const id = await placeOrder(page, email); await page.goto("/account/orders"); await expect(page.getByText(id)).toBeVisible();
});
for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) test(`no page scrolls sideways at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  for (const path of ["/", "/shop-the-look", "/new", "/footwear", "/product/zip-overshirt", "/collections", "/bag", "/size-guide", "/about"]) { await page.goto(path); expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width); }
});
