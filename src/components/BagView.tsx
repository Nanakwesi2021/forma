"use client";
import Link from "next/link";
import { useState } from "react";
import type { ShippingZone } from "@/lib/types";
import { useShop } from "@/lib/store";
import { BagRow, useBagLines } from "./BagDrawer";
import { RecentlyViewed } from "./Purchase";
import { DiscountField, TotalRows, useQuote } from "./Totals";
import { Icon } from "./Icon";

export function BagView({ zones }: { zones: ShippingZone[] }) {
  const lines = useBagLines(), ready = useShop((s) => s.ready);
  const [zone, setZone] = useState("");
  const q = useQuote(lines, { zoneId: zone });
  return (
    <>
      <div className="wrap pt-[clamp(34px,7vh,84px)] min-h-[60vh]">
        <h1 className="display mb-10">Shopping Bag</h1>
        {!ready ? <p className="text-muted">Loading your bag</p> : !lines.length ? <div className="grid gap-6 justify-items-start"><p className="text-lg text-muted">Your bag is empty.</p><Link className="cta w-auto!" href="/shop-the-look">Shop the looks</Link></div> : (
          <div className="grid lg:grid-cols-[1.5fr_1fr] gap-x-[7vw] gap-y-10 items-start">
            <div className="border-t border-line">{lines.map((l) => <BagRow key={l.key} line={l} />)}</div>
            <div className="grid gap-6 lg:sticky lg:top-[calc(var(--header)+28px)]">
              <label className="field">Estimate delivery<select value={zone} onChange={(e) => setZone(e.target.value)}><option value="">Choose a region</option>{zones.map((z) => <option key={z.id} value={z.id}>{z.name}, {z.eta}</option>)}</select></label>
              <DiscountField applied={q.code} problem={q.problem} />
              {q.failed && <p className="form-error" role="alert">{q.failed}</p>}
              <TotalRows totals={q.totals} zoneChosen={!!zone} />
              <Link href="/checkout" className="cta">Checkout <Icon name="right" size={18} className="go" /></Link>
            </div>
          </div>
        )}
      </div>
      <RecentlyViewed />
    </>
  );
}
