import { expect, test } from "@playwright/test";
import { currentLook, lookbookReady } from "./support";

test.beforeEach(async ({ page }) => { await page.goto("/"); await lookbookReady(page); });

test("arrow keys loop in both directions, and never move the footwear", async ({ page }) => {
  const shoe = page.locator(".shoe-copy h2");
  await expect(shoe).toHaveText("Court Low");
  await page.keyboard.press("ArrowRight"); await expect(currentLook(page)).toContainText("Off Duty");
  await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft"); await expect(currentLook(page)).toContainText("Sunday Club");
  await expect(shoe).toHaveText("Court Low");
});
test("dragging moves the models and settles on one", async ({ page }) => {
  const box = (await page.locator(".stage").boundingBox())!, y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.7, y); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.42, y, { steps: 14 }); await page.waitForTimeout(120); await page.mouse.up();
  await expect(currentLook(page)).toContainText("Off Duty");
});
test("a pin opens its product, and closing returns to the pin", async ({ page }) => {
  const pin = page.getByRole("button", { name: "2. Zip Overshirt" }); await pin.click();
  const card = page.getByRole("dialog", { name: "Zip Overshirt" }); await expect(card).toContainText("GH₵450"); await expect(card).toContainText("Closest match");
  await page.keyboard.press("Escape"); await expect(card).toBeHidden(); await expect(pin).toBeFocused();
});
test("the whole look goes into the bag once sizes are chosen", async ({ page }) => {
  await page.getByRole("button", { name: "Look 02, Off Duty" }).click(); await expect(page.locator(".piece")).toHaveCount(3);
  await page.getByRole("button", { name: "Add full look to bag" }).click(); await expect(page.getByText("Choose a size for each piece first")).toBeVisible();
  for (const name of ["Size for Rib Tank", "Waist (inches) for Parachute Cargo", "Shoe size (EU) for Terra Trail"]) { const s = page.getByLabel(name); await s.selectOption(await s.locator("option:not([disabled])").nth(1).getAttribute("value")); }
  await page.getByRole("button", { name: "Add full look to bag" }).click(); await expect(page.getByRole("dialog", { name: "Shopping bag" })).toContainText("GH₵1,540"); await page.reload(); await expect(page.getByRole("button", { name: "Shopping bag, 3 items" })).toBeVisible();
});
test("a shared outfit opens with the same pieces", async ({ page }) => {
  await page.goto("/shop-the-look?look=gallery-opening&pieces=h1.studio-crew.navy,h2.fade-jeans.washed-black");
  await expect(currentLook(page)).toContainText("Gallery Opening"); await expect(page.locator(".panel-list")).toContainText("Navy"); await expect(page.locator(".panel-list")).toContainText("Pace Low removed"); await expect(page.locator(".panel-foot")).toContainText("GH₵920");
});
test("collections change the line-up", async ({ page }) => { await page.getByRole("button", { name: "After Dark" }).click(); await expect(page.locator(".marker")).toHaveCount(3); await expect(currentLook(page)).toContainText("After Hours"); });
test("the shoe explorer moves one place per key press", async ({ page }) => {
  await page.goto("/footwear"); await page.locator(".shoe-copy").getByRole("button", { name: "View details" }).click();
  const title = page.locator(".explorer h2"); await expect(title).toHaveText("Court Low"); await page.keyboard.press("ArrowRight"); await expect(title).toHaveText("Terra Trail"); await page.waitForTimeout(700); await expect(title).toHaveText("Terra Trail");
});
