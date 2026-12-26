"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api } from "@/lib/api";
import { money } from "@/lib/money";
import { zoneForRegion } from "@/lib/pricing";
import { REGIONS } from "@/lib/regions";
import type { Order, PaymentMethod, PublicUser, ShippingZone } from "@/lib/types";
import { useShop, useUi } from "@/lib/store";
import { useBagLines } from "./BagDrawer";
import { DiscountField, TotalRows, useQuote } from "./Totals";

const CHECKS: Record<string, (v: string) => string> = {
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Enter a valid email address."),
  name: (v) => (v.trim() ? "" : "Enter your full name."),
  phone: (v) => (/^\+?\d{9,15}$/.test(v.replace(/[\s()-]/g, "")) ? "" : "Enter a valid phone number."),
  line1: (v) => (v.trim() ? "" : "Enter a street address or landmark."),
  city: (v) => (v.trim() ? "" : "Enter your town or city."),
  region: (v) => (v ? "" : "Choose a region."),
  paymentId: (v) => (v ? "" : "Choose a payment method."),
};

export function CheckoutForm({ zones, payments, user }: { zones: ShippingZone[]; payments: PaymentMethod[]; user: PublicUser | null }) {
  const router = useRouter();
  const lines = useBagLines();
  const { ready, clearBag, code } = useShop();
  const [form, setForm] = useState<Record<string, string>>({ email: user?.email ?? "", name: user?.name ?? "", phone: user?.phone ?? "", line1: "", city: "", region: "", notes: "", paymentId: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const done = useRef(false);
  const el = useRef<HTMLFormElement>(null);
  const zoneInfo = zoneForRegion(form.region, zones), zone = zoneInfo?.id ?? "";
  const covered = REGIONS.filter((r) => zoneForRegion(r, zones));
  const q = useQuote(lines, { region: form.region });
  const short = lines.some((l) => l.qty > l.left);

  const set = (k: string) => (e: { target: { value: string } }) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: "" })); };
  const check = (k: string) => () => { if (form[k]) setErrors((x) => ({ ...x, [k]: CHECKS[k](form[k]) })); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const found = Object.fromEntries(Object.entries(CHECKS).map(([k, fn]) => [k, fn(form[k])]).filter(([, m]) => m));
    setErrors(found); setFailure("");
    if (Object.keys(found).length) { el.current?.querySelector<HTMLElement>(`[name="${Object.keys(found)[0]}"]`)?.focus(); return; }
    setBusy(true);
    try {
      const { email, paymentId, ...address } = form;
      const order = await api<Order>("/api/orders", { body: { lines: lines.map(({ productId, colourId, size, qty }) => ({ productId, colourId, size, qty })), code: q.code ?? "", paymentId, email, address } });
      // the order exists now, so nothing after this point may look like a failure
      useUi.setState({ lastOrder: order });
      try { sessionStorage.setItem("forma-order", JSON.stringify(order)); } catch { /* storage is blocked; the copy in memory is enough */ }
      done.current = true;
      router.push("/order-confirmed");
      clearBag();
      router.refresh();
    } catch (err) { setFailure((err as Error).message); setBusy(false); }
  };
  const input = (k: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="field"><label htmlFor={k}>{label}</label><input id={k} name={k} value={form[k]} onChange={set(k)} onBlur={check(k)} aria-invalid={!!errors[k]} aria-describedby={`${k}-e`} {...props} />{errors[k] && <span id={`${k}-e`} className="form-error font-normal">{errors[k]}</span>}</div>
  );
  if (!ready || done.current) return <div className="wrap pt-24 min-h-[70vh]"><p className="text-muted">{done.current ? "Placing your order" : "Loading checkout"}</p></div>;
  if (!lines.length) return <div className="wrap pt-24 min-h-[60vh] grid content-start justify-items-start gap-6"><h1 className="display">Checkout</h1><p className="text-lg text-muted">Your bag is empty, so there is nothing to check out.</p><Link className="cta w-auto!" href="/shop-the-look">Shop the looks</Link></div>;
  return (
    <div className="wrap pt-[clamp(30px,6vh,70px)]">
      <h1 className="display mb-8">Checkout</h1>
      <div className="grid lg:grid-cols-[1.35fr_1fr] gap-x-[7vw] gap-y-12 items-start">
        <form ref={el} id="checkout" noValidate onSubmit={submit} className="grid gap-12 max-lg:order-2">
          <section className="grid gap-5"><h2 className="title-3">Contact</h2>
            {!user && <p className="text-muted -mt-2">Checking out as a guest. <Link className="text-ink underline underline-offset-4" href="/login?next=/checkout">Sign in</Link> to keep this order in your account.</p>}
            {input("email", "Email", { type: "email", autoComplete: "email" })}
            {input("phone", "Phone", { type: "tel", autoComplete: "tel", placeholder: "024 000 0000" })}
          </section>
          <section className="grid gap-5"><h2 className="title-3">Delivery</h2>
            {input("name", "Full name", { autoComplete: "name" })}
            {input("line1", "Street address or landmark", { autoComplete: "street-address" })}
            <div className="grid sm:grid-cols-2 gap-5">{input("city", "Town or city", { autoComplete: "address-level2" })}
              <div className="field"><label htmlFor="region">Region</label><select id="region" name="region" value={form.region} onChange={set("region")} aria-invalid={!!errors.region}><option value="">Choose a region</option>{covered.map((r) => <option key={r}>{r}</option>)}</select>{errors.region && <span className="form-error font-normal">{errors.region}</span>}</div></div>
            {zoneInfo && <p className="text-[.95rem]">Delivery to {form.region}: {q.totals.shipping ? money(q.totals.shipping) : "free"}, {zoneInfo.eta}.</p>}
            <div className="field"><label htmlFor="notes">Delivery notes (optional)</label><textarea id="notes" rows={3} maxLength={400} value={form.notes} onChange={set("notes")} /></div>
          </section>
          <section><h2 className="title-3 mb-2">Payment</h2><p className="text-muted mb-4 leading-normal">This is a preview store. Your choice is recorded, no payment details are collected and nothing is charged online.</p>
            <div role="radiogroup" aria-label="Payment method" className="border-t border-line">{payments.map((p) => <label key={p.id} className="flex items-center gap-4 border-b border-line min-h-[68px]"><input type="radio" name="paymentId" className="size-5 accent-ink" value={p.id} checked={form.paymentId === p.id} onChange={set("paymentId")} /><span><span className="block font-medium">{p.name}</span><span className="block text-sm text-muted">{p.description}</span></span></label>)}</div>
            {errors.paymentId && <p className="form-error mt-2">{errors.paymentId}</p>}
          </section>
          <div>{failure && <p className="form-error mb-3" role="alert">{failure}</p>}{short && <p className="form-error mb-3">Some pieces are no longer available in that quantity. <Link href="/bag" className="underline">Review your bag</Link>.</p>}
            <button className="cta" disabled={busy || short}>{busy ? "Placing order" : `Place test order, ${money(q.totals.total)}`}</button></div>
        </form>
        <aside className="grid gap-6 bg-paper p-[clamp(18px,2.4vw,36px)] lg:sticky lg:top-[calc(var(--header)+24px)]" aria-label="Order summary">
          <div className="flex justify-between items-baseline"><h2 className="title-3">Your order</h2><Link className="underlined text-sm!" href="/bag">Edit bag</Link></div>
          <ul className="grid gap-4">{lines.map((l) => <li key={l.key} className="flex gap-4 items-center"><Image src={l.image} alt="" width={120} height={132} sizes="60px" className="w-[60px] h-[66px] object-contain" /><span className="flex-1 min-w-0"><span className="block font-medium tracking-[-.02em]">{l.product.name}</span><span className="block text-sm text-muted">{l.colour}, {l.size}{l.qty > 1 && `, ${l.qty} pieces`}</span></span><span className="text-[.95rem]">{money(l.price * l.qty)}</span></li>)}</ul>
          <DiscountField applied={q.code} problem={code ? q.problem : null} />
          {q.failed && <p className="form-error" role="alert">{q.failed}</p>}
          <TotalRows totals={q.totals} zoneChosen={!!zone} />
        </aside>
      </div>
    </div>
  );
}
