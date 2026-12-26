import Link from "next/link";
const GROUPS: [string, [string, string][]][] = [
  ["Shop", [["Shop the Look", "/shop-the-look"], ["New arrivals", "/new"], ["Women", "/women"], ["Men", "/men"], ["Unisex", "/unisex"], ["Collections", "/collections"]]],
  ["Help", [["Size guide", "/size-guide"], ["Shipping and returns", "/shipping-returns"], ["Track an order", "/track-order"], ["FAQ", "/faq"], ["Contact", "/contact"]]],
  ["FORMA", [["About", "/about"], ["Account", "/account"], ["Privacy", "/privacy"], ["Terms", "/terms"]]],
];
export function Footer() {
  return (
    <footer className="wrap border-t border-line pt-14 pb-10 mt-24">
      <div className="grid gap-10 md:grid-cols-[1.6fr_repeat(3,1fr)]">
        <p className="logo self-start">FORMA<sup>®</sup></p>
        {GROUPS.map(([title, links]) => (
          <nav key={title} aria-label={title}><h2 className="micro mb-2">{title}</h2>
            <ul>{links.map(([t, h]) => <li key={h}><Link href={h} className="inline-flex items-center min-h-10 text-[.95rem] hover:underline underline-offset-4">{t}</Link></li>)}</ul></nav>
        ))}
      </div>
      <div className="flex flex-wrap justify-between gap-3 mt-14 text-sm text-muted"><span>Accra, Ghana</span><span>Prices in Ghana cedis (GH₵)</span></div>
    </footer>
  );
}
