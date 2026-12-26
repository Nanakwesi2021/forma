"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { money } from "@/lib/money";
import { subtotalOf } from "@/lib/pricing";
import type { Totals } from "@/lib/types";
import { useShop } from "@/lib/store";
import type { ResolvedLine } from "./BagDrawer";

interface Quote { totals: Totals; problem: string | null; code: string | null }
/** Asks the server for totals, so the browser never decides a discount or a delivery fee. */
export function useQuote(lines: ResolvedLine[], to: { zoneId?: string; region?: string }) {
  const code = useShop((s) => s.code);
  const [answer, setQuote] = useState<Quote | null>(null);
  const [failed, setFailed] = useState("");
  const body = JSON.stringify({ lines: lines.map(({ productId, colourId, size, qty }) => ({ productId, colourId, size, qty })), code, ...to });
  useEffect(() => {
    const input = JSON.parse(body);
    if (!input.lines.length) return;
    let live = true;
    api<Quote>("/api/quote", { body: input }).then((q) => { if (live) { setQuote(q); setFailed(""); } }, (e) => { if (live) setFailed(e.message); });
    return () => { live = false; };
  }, [body]);
  const subtotal = subtotalOf(lines), quote = lines.length ? answer : null;
  return { totals: quote?.totals ?? { subtotal, discount: 0, shipping: 0, total: subtotal }, code: quote?.code ?? null, problem: quote?.problem ?? null, failed };
}

export function DiscountField({ applied, problem }: { applied: string | null; problem: string | null }) {
  const setCode = useShop((s) => s.setCode);
  const [value, setValue] = useState("");
  if (applied) return <p className="flex justify-between items-center min-h-11">Code {applied} applied<button className="underlined text-sm! min-h-11!" onClick={() => setCode("")}>Remove</button></p>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); setCode(value.trim().toUpperCase()); }}>
      <label className="field" htmlFor="code">Discount code</label>
      <div className="flex mt-1.5"><input id="code" className="input uppercase" value={value} onChange={(e) => setValue(e.target.value)} autoComplete="off" aria-invalid={!!problem} aria-describedby="code-problem" /><button className="cta w-auto! min-h-[50px]!" disabled={!value.trim()}>Apply</button></div>
      <p id="code-problem" className="form-error mt-2" role="alert">{problem}</p>
    </form>
  );
}
export function TotalRows({ totals, zoneChosen }: { totals: Totals; zoneChosen: boolean }) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-y-2.5 text-[.95rem] [&>dd]:text-right" aria-live="polite">
      <dt>Subtotal</dt><dd>{money(totals.subtotal)}</dd>
      {totals.discount > 0 && <><dt>Discount</dt><dd>−{money(totals.discount)}</dd></>}
      <dt>Delivery</dt><dd>{!zoneChosen ? "Choose a region" : totals.shipping ? money(totals.shipping) : "Free"}</dd>
      <dt className="text-xl tracking-[-.03em] pt-3 mt-1 border-t border-line">Total</dt><dd className="text-xl font-medium tracking-[-.03em] pt-3 mt-1 border-t border-line">{money(totals.total)}</dd>
    </dl>
  );
}
