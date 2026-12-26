// @vitest-environment jsdom
import { beforeEach, describe, expect, test, vi } from "vitest";
import { outfitUrl } from "@/lib/outfits";
import { useShop, useUi } from "@/lib/store";

const tee = { productId: "box-tee", colourId: "black", size: "M", qty: 1 }, key = "box-tee|black|M";
beforeEach(() => useShop.setState({ bag: [], wishlist: [], outfits: [], recent: [], code: "" }));

describe("bag", () => {
  test("merges the same piece, keeps variants apart and caps a line at ten", () => {
    const s = useShop.getState(); s.add([tee]); s.add([{ ...tee, qty: 3 }, { ...tee, size: "L" }]);
    expect(useShop.getState().bag.map((l) => [l.size, l.qty])).toEqual([["M", 4], ["L", 1]]);
    s.add([{ ...tee, qty: 9 }]); expect(useShop.getState().bag[0].qty).toBe(10);
  });
  test("quantity zero removes the line, and clearing also drops the code", () => {
    const s = useShop.getState(); s.add([tee]); s.setQty(key, 5); expect(useShop.getState().bag[0].qty).toBe(5);
    s.setQty(key, 0); expect(useShop.getState().bag).toEqual([]);
    s.add([tee]); s.remove(key); expect(useShop.getState().bag).toEqual([]);
    s.add([tee]); s.setCode("X"); s.clearBag(); expect([useShop.getState().bag, useShop.getState().code]).toEqual([[], ""]);
  });
  test("is written to storage and read back", async () => {
    useShop.getState().add([tee]); const raw = localStorage.getItem("forma")!;
    useShop.setState({ bag: [] }); localStorage.setItem("forma", raw); await useShop.persist.rehydrate();
    expect(useShop.getState().bag).toEqual([tee]); expect(useShop.getState().ready).toBe(true);
  });
});
test("wishlist, outfits and recently viewed", () => {
  const s = useShop.getState(), o = { id: "o", lookId: "l", name: "L", pieces: [] };
  s.toggleWish("a"); s.toggleWish("b"); s.toggleWish("a"); expect(useShop.getState().wishlist).toEqual(["b"]);
  s.toggleOutfit(o); expect(useShop.getState().outfits).toEqual([o]); s.toggleOutfit(o); expect(useShop.getState().outfits).toEqual([]);
  for (let i = 0; i < 14; i++) s.viewed(`p${i}`); s.viewed("p5"); expect(useShop.getState().recent).toHaveLength(12); expect(useShop.getState().recent[0]).toBe("p5");
});
test("a message clears itself, and an old timer never clears a newer message", () => {
  vi.useFakeTimers(); const { say, open } = useUi.getState();
  say("one"); vi.advanceTimersByTime(2000); say("two"); vi.advanceTimersByTime(1500); expect(useUi.getState().toast?.text).toBe("two");
  vi.advanceTimersByTime(2000); expect(useUi.getState().toast).toBeNull(); open("bag"); expect(useUi.getState().overlay).toBe("bag"); vi.useRealTimers();
});
test("outfit links keep every piece, or fall back to the look", () => {
  expect(decodeURIComponent(outfitUrl("a", [{ slot: "h1", productId: "p", colourId: "c" }]))).toBe("/shop-the-look?look=a&pieces=h1.p.c");
  expect(outfitUrl("a", [{ slot: "", productId: "p", colourId: "c" }])).toBe("/shop-the-look?look=a"); expect(outfitUrl("a", [])).toBe("/shop-the-look?look=a");
});
