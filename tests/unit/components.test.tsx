// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { CatalogProvider } from "@/components/Catalog";
import { Dialog } from "@/components/Dialog";
import { OutfitPanel, piecesFor, type Piece } from "@/components/OutfitPanel";
import { SizeGuide } from "@/components/SizeGuide";
import { useShop, useUi } from "@/lib/store";
import { shopLooks, shopProducts } from "../support/data";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn(), refresh }), useSearchParams: () => new URLSearchParams() }));
beforeEach(() => { useShop.setState({ bag: [], wishlist: [], outfits: [], recent: [], code: "" }); useUi.setState({ overlay: null, toast: null }); });

describe("dialog", () => {
  test("closing an inner dialog leaves the outer one open", async () => {
    const outer = vi.fn();
    const Two = () => { const [inner, setInner] = useState(true); return <Dialog open onClose={outer} title="Outer"><Dialog open={inner} onClose={() => setInner(false)} title="Inner"><p>inside</p></Dialog></Dialog>; };
    render(<Two />); await userEvent.click(within(screen.getByRole("dialog", { name: "Inner" })).getByRole("button", { name: "Close" })); expect(screen.queryByRole("dialog", { name: "Inner" })).toBeNull(); expect(outer).not.toHaveBeenCalled(); expect(screen.getByRole("dialog", { name: "Outer" })).toBeTruthy();
  });
  test("a late close event does not shut a dialog that has been reopened", () => {
    const onClose = vi.fn(), { rerender } = render(<Dialog open onClose={onClose} title="Form">x</Dialog>), d = screen.getByRole("dialog");
    rerender(<Dialog open={false} onClose={onClose} title="Form">x</Dialog>); rerender(<Dialog open onClose={onClose} title="Form">x</Dialog>); fireEvent(d, new Event("close")); expect(onClose).not.toHaveBeenCalled();
  });
  test("Escape and the backdrop ask the owner to close", () => { const onClose = vi.fn(); render(<Dialog open onClose={onClose} title="Form">x</Dialog>); fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true })); fireEvent.click(screen.getByRole("dialog")); expect(onClose).toHaveBeenCalledTimes(2); });
});

describe("outfit panel", () => {
  const products = shopProducts(), map = new Map(products.map((p) => [p.id, p])), look = shopLooks()[0];
  function Panel() { const [pieces, setPieces] = useState<Piece[]>(() => piecesFor(look, map)); return <CatalogProvider products={products}><OutfitPanel look={look} pieces={pieces} onChange={setPieces} hot={null} onHot={() => undefined} visible /></CatalogProvider>; }
  const total = () => screen.getByText("Complete the look").parentElement!.querySelector("strong")!.textContent;
  test("removing, restoring and swapping keep the total right", async () => {
    const user = userEvent.setup(); render(<Panel />); expect(total()).toBe("GH₵2,140");
    await user.click(screen.getByRole("button", { name: "Remove Halo Wrap" })); expect(total()).toBe("GH₵1,750"); await user.click(screen.getByRole("button", { name: "Put back" })); expect(total()).toBe("GH₵2,140");
    await user.click(screen.getByRole("button", { name: "Replace Zip Overshirt" })); await user.click(within(screen.getByRole("dialog", { name: "Replace Zip Overshirt" })).getByRole("button", { name: /Studio Crew/ })); expect(total()).toBe("GH₵2,070"); await user.click(screen.getByRole("button", { name: "Swap back to Zip Overshirt" })); expect(total()).toBe("GH₵2,140");
  });
  test("asks for missing sizes, then adds every piece", async () => {
    const user = userEvent.setup(); render(<Panel />); await user.click(screen.getByRole("button", { name: "Add full look to bag" })); expect(useUi.getState().toast?.text).toMatch(/Choose a size/); expect(screen.getAllByRole("combobox").filter((s) => s.getAttribute("aria-invalid") === "true")).toHaveLength(3); expect(useShop.getState().bag).toEqual([]);
    for (const s of screen.getAllByRole("combobox")) await user.selectOptions(s, [...(s as HTMLSelectElement).options].find((o) => o.value && !o.disabled)!.value);
    await user.click(screen.getByRole("button", { name: "Add full look to bag" })); expect(useShop.getState().bag.map((l) => l.productId)).toEqual(["halo-wrap", "zip-overshirt", "wide-leg-jeans", "court-low"]); expect(useUi.getState().overlay).toBe("bag");
  });
});

test("size guide converts units and suggests a size", async () => {
  const user = userEvent.setup(), pick = vi.fn(); render(<SizeGuide system="apparel" onPick={pick} />); await user.type(screen.getByLabelText(/Your chest/), "97"); expect(screen.getByText(/We suggest M/)).toBeTruthy(); await user.click(screen.getByRole("button", { name: "Use this size" })); expect(pick).toHaveBeenCalledWith("M");
  await user.click(screen.getByRole("button", { name: "Show inches" })); await user.type(screen.getByLabelText(/Your chest/), "38"); expect(screen.getByText(/We suggest M/)).toBeTruthy();
});
test("the product form protects unsaved work, then saves once", async () => {
  const { ResourceEditor } = await import("@/components/admin/ResourceEditor"), { ConfirmHost } = await import("@/components/admin/Confirm"), user = userEvent.setup();
  const send = vi.fn(async () => Response.json({ id: "launch" })); vi.stubGlobal("fetch", send);
  render(<><ResourceEditor sectionId="banners" rows={[{ id: "launch", text: "Hello", href: "", status: "active" }]} options={{ products: [], looks: [], models: [], categories: [] }} /><ConfirmHost /></>);
  await user.click(screen.getByRole("button", { name: "Edit Hello" })); await user.type(screen.getByLabelText("Text"), " there"); await user.click(within(screen.getByRole("dialog", { name: "Edit Hello there" })).getByRole("button", { name: "Close" }));
  await user.click(await screen.findByRole("button", { name: "Go back" })); expect((screen.getByLabelText("Text") as HTMLInputElement).value).toBe("Hello there");
  await user.click(screen.getByRole("button", { name: "Save" })); await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull()); expect(send).toHaveBeenCalledTimes(1); expect(JSON.parse((send.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toMatchObject({ id: "launch", text: "Hello there" }); expect(refresh).toHaveBeenCalled();
});
