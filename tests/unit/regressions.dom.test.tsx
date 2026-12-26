// @vitest-environment jsdom
/** Browser-side regressions. Each was written first and seen to fail. */
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { CatalogProvider } from "@/components/Catalog";
import { useShop } from "@/lib/store";
import { seed, shopLooks, shopProducts } from "../support/data";
import type { PaymentMethod, ShippingZone } from "@/lib/types";

const push = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push, refresh: vi.fn() }), useSearchParams: () => new URLSearchParams() }));
beforeEach(() => { useShop.setState({ ready: false, bag: [], wishlist: [], outfits: [], recent: [], code: "" }); });
const inShop = (ui: React.ReactNode) => render(<CatalogProvider products={shopProducts()}>{ui}</CatalogProvider>);
const save = (state: unknown) => localStorage.setItem("forma", JSON.stringify({ state, version: 1 }));

test("damaged saved data is dropped instead of breaking every page", async () => {
  save({ bag: null, wishlist: "x", outfits: [{ id: 1 }], recent: [null, "box-tee"], code: 7 });
  await act(() => useShop.persist.rehydrate());
  const s = useShop.getState();
  expect([s.bag, s.wishlist, s.outfits, s.recent, s.code]).toEqual([[], [], [], ["box-tee"], ""]);
});
test("the bag count ignores pieces that are no longer sold", async () => {
  save({ bag: [{ productId: "gone", colourId: "x", size: "M", qty: 4 }, { productId: "box-tee", colourId: "black", size: "M", qty: 2 }], wishlist: [], outfits: [], recent: [], code: "" });
  const { Header } = await import("@/components/Header");
  inShop(<Header banner={null} />);
  expect(await screen.findByRole("button", { name: "Shopping bag, 2 items" })).toBeTruthy();
});
test("a saved outfit opens with the pieces that were saved, not the original look", async () => {
  const { WishlistView } = await import("@/components/WishlistView");
  save({ bag: [], wishlist: [], recent: [], code: "", outfits: [{ id: "o", lookId: "studio-day", name: "Studio Day", pieces: [{ slot: "h2", productId: "studio-crew", colourId: "navy" }] }] });
  inShop(<WishlistView images={{}} />);
  const link = (await screen.findAllByRole("link")).find((a) => a.getAttribute("href")?.includes("studio-day"));
  expect(decodeURIComponent(link!.getAttribute("href")!)).toBe("/shop-the-look?look=studio-day&pieces=h2.studio-crew.navy");
});
test("an order that went through is never reported as failed when the browser blocks storage", async () => {
  const { CheckoutForm } = await import("@/components/CheckoutForm"), user = userEvent.setup();
  save({ bag: [{ productId: "box-tee", colourId: "black", size: "M", qty: 1 }], wishlist: [], outfits: [], recent: [], code: "" });
  const totals = { subtotal: 24000, discount: 0, shipping: 3000, total: 27000 };
  vi.stubGlobal("fetch", vi.fn(async (url: string) => Response.json(url === "/api/quote" ? { totals, problem: null, code: null } : { id: "FM-123456" })));
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage) { if (this === sessionStorage) throw new DOMException("blocked", "QuotaExceededError"); });
  inShop(<CheckoutForm zones={seed<ShippingZone>("shipping")} payments={seed<PaymentMethod>("payments")} user={null} />);
  for (const [label, value] of [["Email", "a@b.co"], ["Phone", "0240000000"], ["Full name", "Ama"], ["Street address or landmark", "1 St"], ["Town or city", "Accra"]]) await user.type(await screen.findByLabelText(label), value);
  await user.selectOptions(screen.getByLabelText("Region"), "Greater Accra");
  await user.click(screen.getByRole("radio", { name: /Card/ }));
  await user.click(screen.getByRole("button", { name: /Place test order/ }));
  await waitFor(() => expect(push).toHaveBeenCalledWith("/order-confirmed"));
  expect(screen.queryByRole("alert")).toBeNull();
});
test("the lookbook shows nothing, rather than crashing, when there are no looks", async () => {
  const { Lookbook } = await import("@/components/Lookbook");
  expect(() => inShop(<Lookbook looks={[]} collections={[]} title="T" intro="I" />)).not.toThrow();
});
test("closing a pin's card returns the keyboard to that pin", async () => {
  const { Lookbook } = await import("@/components/Lookbook"), user = userEvent.setup();
  inShop(<Lookbook looks={shopLooks()} collections={[]} title="T" intro="I" />);
  const pin = await screen.findByRole("button", { name: "2. Zip Overshirt" });
  await user.click(pin); await user.click(screen.getByRole("button", { name: "Close preview" }));
  expect(document.activeElement).toBe(pin);
});
test("two identical pieces in one outfit are checked against stock together", async () => {
  const { useAddToBag } = await import("@/components/Pickers"), product = { ...shopProducts().find((p) => p.id === "box-tee")!, stock: { "black|M": 1 } };
  let add!: ReturnType<typeof useAddToBag>;
  const Probe = () => { add = useAddToBag(); return null; };
  inShop(<Probe />);
  let ok = true; act(() => { ok = add([{ product, colourId: "black", size: "M" }, { product, colourId: "black", size: "M" }]); });
  expect(ok).toBe(false); expect(useShop.getState().bag).toEqual([]);
});
