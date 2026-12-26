import { expect, test } from "@playwright/test";
import { placeOrder, signIn } from "./support";

test("the admin is closed to visitors", async ({ page }) => { await page.goto("/admin/orders"); await expect(page).toHaveURL(/\/login/); });
test("publish a look: upload, pin, save, and see it in the shop", async ({ page }) => {
  await signIn(page, "/admin/lookbook"); await page.getByRole("button", { name: "New look" }).click();
  await page.locator('input[type="file"]').setInputFiles("public/images/models/look-4.webp"); await expect(page.locator('[data-testid="board"] img')).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill("Browser Test Look"); const board = (await page.locator('[data-testid="board"]').boundingBox())!;
  await page.locator('[data-testid="board"]').click({ position: { x: board.width * 0.6, y: board.height * 0.33 } }); await page.getByLabel("Product for pin 1").selectOption("cropped-bomber"); await page.getByLabel("Status").selectOption("active");
  await page.getByRole("button", { name: "Save look" }).click(); await expect(page.getByText("Look saved and live in the shop")).toBeVisible();
  await page.goto("/shop-the-look?look=browser-test-look"); await expect(page.getByRole("button", { name: "1. Cropped Bomber" })).toBeVisible();
  await page.goto("/admin/lookbook?look=browser-test-look"); await page.getByRole("button", { name: "Delete look" }).click(); await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click(); await expect(page.locator("main select").first()).not.toContainText("Browser Test Look");
});
test("a product form warns before losing work, then saves", async ({ page }) => {
  await signIn(page, "/admin/products"); const row = page.getByRole("row", { name: /Lug Loafer/ }); await row.getByRole("button", { name: "Edit Lug Loafer" }).click(); const form = page.getByRole("dialog", { name: /Edit Lug Loafer/ });
  await form.getByLabel("Price (GH₵)").fill("895"); await form.getByRole("button", { name: "Close" }).click(); await page.getByRole("button", { name: "Go back" }).click(); await form.getByRole("button", { name: "Save" }).click(); await expect(form).toBeHidden(); await expect(page.getByText("Close without saving")).toBeHidden(); await expect(row).toContainText("GH₵895");
  await page.goto("/product/lug-loafer"); await expect(page.locator(".pdp-buy")).toContainText("GH₵895");
});
test("an order goes from placed to delivered, and a return puts stock back", async ({ page }) => {
  const id = await placeOrder(page, "flow@example.test"); await signIn(page, "/admin/orders"); const order = page.locator("details.fold").filter({ hasText: id }); await order.locator("summary").click();
  await order.getByLabel(/Courier tracking/).fill("ACC-1"); for (const step of ["packed", "dispatched", "delivered"]) await order.getByRole("button", { name: `Mark as ${step}` }).click(); await expect(order.locator("summary")).toContainText("Delivered");
  await page.goto("/track-order"); await page.getByLabel("Order number").fill(id); await page.getByLabel("Email").fill("flow@example.test"); await page.getByRole("button", { name: "Track", exact: true }).click(); await expect(page.getByText("ACC-1")).toBeVisible();
  await page.getByRole("button", { name: "Start a return" }).click(); await page.getByLabel(/What would you like to return/).fill("Too large"); await page.getByRole("button", { name: "Request return" }).click(); await expect(page.getByText(/Return requested/)).toBeVisible();
  await page.goto("/admin/returns"); const request = page.getByRole("article").filter({ hasText: id }); await request.getByRole("button", { name: "Approve" }).click(); await request.getByRole("button", { name: "Mark as refunded" }).click(); await page.getByRole("button", { name: /Finished/ }).click(); await expect(request).toContainText("Pieces returned to stock");
});
test("saving stock never flashes the old figure", async ({ page }) => {
  await signIn(page, "/admin/inventory"); const cell = page.getByLabel("Zip Overshirt, Forest, S", { exact: true }); await cell.fill("44"); await page.getByRole("button", { name: "Save stock" }).click(); await expect(page.getByText("not saved")).toBeHidden(); await expect(cell).toHaveValue("44"); await page.reload(); await expect(cell).toHaveValue("44");
});
