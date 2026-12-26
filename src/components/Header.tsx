"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { Banner } from "@/lib/types";
import { useShop, useUi } from "@/lib/store";
import { Icon } from "./Icon";
import { Dialog } from "./Dialog";
import { BagDrawer, useBagLines } from "./BagDrawer";
import { SearchDrawer } from "./SearchDrawer";

const NAV = [["Shop the Look", "/shop-the-look"], ["New", "/new"], ["Women", "/women"], ["Men", "/men"], ["Footwear", "/footwear"], ["Accessories", "/accessories"]];
const MORE = [["Unisex", "/unisex"], ["Clothing", "/clothing"], ["Collections", "/collections"], ["About", "/about"], ["Size guide", "/size-guide"], ["Contact", "/contact"], ["Account", "/account"], ["Track an order", "/track-order"]];

export function Header({ banner }: { banner: Banner | null }) {
  const path = usePathname();
  const count = useBagLines().reduce((n, l) => n + l.qty, 0);
  const wishes = useShop((s) => s.wishlist.length);
  const { overlay, open, toast } = useUi();
  useEffect(() => { open(null); }, [path, open]);
  if (path.startsWith("/admin")) return toast && <div key={toast.id} role="status" className="toast">{toast.text}</div>;
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:top-2 focus:left-2 focus:bg-ink focus:text-white focus:px-4 focus:py-3">Skip to content</a>
      {banner && <p className="banner">{banner.href ? <Link href={banner.href}>{banner.text}</Link> : banner.text}</p>}
      <header className="site-header">
        <div className="flex items-center gap-1">
          <button className="icon-btn menu-btn -ml-3" aria-label="Open menu" onClick={() => open("menu")}><Icon name="menu" size={23} /></button>
          <Link className="logo" href="/" aria-label="FORMA home">FORMA<sup>®</sup></Link>
        </div>
        <nav className="site-nav" aria-label="Main">{NAV.map(([t, h]) => <Link key={h} href={h} aria-current={path === h ? "page" : undefined}>{t}</Link>)}</nav>
        <div className="flex items-center -mr-2 sm:gap-1">
          <button className="icon-btn" aria-label="Search" onClick={() => open("search")}><Icon name="search" /></button>
          <Link className="icon-btn hide-sm" href="/account" aria-label="Account"><Icon name="user" /></Link>
          <Link className="icon-btn" href="/wishlist" aria-label={`Wishlist, ${wishes} saved`}><Icon name="heart" fill={wishes > 0} /></Link>
          <button className="icon-btn grid-flow-col gap-2 text-[.9rem] font-medium tabular-nums" aria-label={`Shopping bag, ${count} ${count === 1 ? "item" : "items"}`} onClick={() => open("bag")}><Icon name="bag" /><span>{count}</span></button>
        </div>
      </header>
      <BagDrawer open={overlay === "bag"} onClose={() => open(null)} />
      <SearchDrawer open={overlay === "search"} onClose={() => open(null)} />
      <Dialog open={overlay === "menu"} onClose={() => open(null)} title="Menu">
        <nav aria-label="Menu" className="grid pt-4">
          {NAV.map(([t, h]) => <Link key={h} href={h} className="text-[2rem] tracking-[-.055em] font-medium py-2" aria-current={path === h ? "page" : undefined} onClick={() => open(null)}>{t}</Link>)}
          <div className="grid grid-cols-2 border-t border-line mt-6 pt-4">{MORE.map(([t, h]) => <Link key={h} href={h} className="min-h-11 flex items-center text-[.95rem]" onClick={() => open(null)}>{t}</Link>)}</div>
        </nav>
      </Dialog>
      {toast && <div key={toast.id} role="status" className="toast">{toast.text}</div>}
    </>
  );
}
