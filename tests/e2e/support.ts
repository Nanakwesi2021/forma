import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";

const env = () => Object.fromEntries(readFileSync(".env.local", "utf8").split("\n").filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
export async function signIn(page: Page, to = "/admin") {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = env();
  await page.goto(`/login?next=${to}`);
  await page.getByLabel("Email").fill(ADMIN_EMAIL);
  await page.getByLabel("Password").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(new RegExp(`${to}$`));
}
/** The outfit panel is only marked visible once the page is interactive, so keys pressed after this are never lost. */
export const lookbookReady = (page: Page) => expect(page.locator(".panel")).toHaveAttribute("data-visible", "true");
export const currentLook = (page: Page) => page.locator('.marker[aria-current="true"]');
/** Picks the first size that is not sold out inside a part of the page. */
export const firstSize = (page: Page, inside: string) => page.locator(`${inside} .size:not([aria-disabled="true"])`).first();
export async function placeOrder(page: Page, email: string) {
  await page.goto("/product/studio-crew");
  await firstSize(page, ".pdp-buy").click();
  await page.getByRole("button", { name: "Buy now" }).click();
  await expect(page.getByRole("heading", { name: "Checkout", level: 1 })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Phone").fill("024 000 0000");
  await page.getByLabel("Full name").fill("Ama Test");
  await page.getByLabel("Street address or landmark").fill("1 Test Street");
  await page.getByLabel("Town or city").fill("Kumasi");
  await page.getByLabel("Region").selectOption("Ashanti");
  await page.getByRole("radio", { name: /Card/ }).check();
  await page.getByRole("button", { name: /Place test order/ }).click();
  await expect(page.getByRole("heading", { name: "Thank you, Ama." })).toBeVisible();
  return (await page.getByText(/FM-\d{6}/).first().textContent())!.match(/FM-\d{6}/)![0];
}
