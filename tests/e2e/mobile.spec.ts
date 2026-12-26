import { expect, test, type Page } from "@playwright/test";
import { currentLook, lookbookReady } from "./support";

/** A real touch swipe, sent through the browser's own input pipeline. */
async function swipe(page: Page, from: [number, number], to: [number, number]) {
  const cdp = await page.context().newCDPSession(page), send = (type: "touchStart" | "touchMove" | "touchEnd", p?: [number, number]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
  await send("touchStart", from); for (let i = 1; i <= 8; i++) await send("touchMove", [from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8]); await send("touchEnd");
}
test.beforeEach(async ({ page }) => { await page.goto("/shop-the-look"); await lookbookReady(page); });

test("one swipe moves one look", async ({ page }) => { const b = (await page.locator(".stage").boundingBox())!, y = b.y + b.height / 2; await swipe(page, [b.width * 0.85, y], [b.width * 0.15, y]); await expect(currentLook(page)).toHaveAttribute("aria-label", /Off Duty/); });
test("the outfit sheet opens, closes and hides behind a pin's card", async ({ page }) => {
  const sheet = page.locator(".panel"); await sheet.locator(".panel-head").tap(); await expect(sheet).toHaveAttribute("data-sheet", "open"); await expect(page.getByRole("button", { name: "Add full look to bag" })).toBeInViewport();
  await page.keyboard.press("Escape"); await expect(sheet).toHaveAttribute("data-sheet", "closed"); await page.getByRole("button", { name: "2. Zip Overshirt" }).tap(); await expect(page.getByRole("dialog", { name: "Zip Overshirt" })).toBeInViewport(); await expect(sheet).toHaveAttribute("data-visible", "false");
});
test("the buy bar follows once the main button has scrolled away", async ({ page }) => { await page.goto("/product/pace-low"); const bar = page.locator(".sticky-buy"); await expect(bar).toHaveAttribute("data-on", "false"); await page.getByRole("heading", { name: "You may also like" }).scrollIntoViewIfNeeded(); await expect(bar).toHaveAttribute("data-on", "true"); await page.evaluate(() => scrollTo(0, 0)); await expect(bar).toHaveAttribute("data-on", "false"); });
test("the menu reaches every main page", async ({ page }) => { await page.getByRole("button", { name: "Open menu" }).tap(); await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Women" }).tap(); await expect(page).toHaveURL(/women/); await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden(); });
