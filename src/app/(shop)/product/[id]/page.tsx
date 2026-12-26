import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { ProductCard } from "@/components/ProductCard";
import { ProductTop, RecentlyViewed } from "@/components/Purchase";
import { money } from "@/lib/money";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { getLooks, getProducts, getZones } from "@/server/catalog";

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = async () => (await getProducts()).map(({ id }) => ({ id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params, p = (await getProducts()).find((x) => x.id === id);
  return p ? { title: `${p.name} in ${p.colours[0].name}`, description: p.description, alternates: { canonical: `/product/${p.id}` }, openGraph: { title: p.name, description: p.description, images: [p.colours[0].image] } } : {};
}

function Fold({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) {
  return <details className="fold" open={open}><summary>{title}<Icon name="plus" size={17} /></summary><div className="pb-6 text-[.95rem] leading-relaxed text-[#4a4a46]">{children}</div></details>;
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const [products, looks, zones] = await Promise.all([getProducts(), getLooks(), getZones()]);
  const p = products.find((x) => x.id === id);
  if (!p) notFound();
  const pairs = p.pairsWith.flatMap((x) => products.find((q) => q.id === x) ?? []);
  const related = products.filter((q) => q.id !== p.id && !p.pairsWith.includes(q.id) && q.department === p.department).sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category)).slice(0, 4);
  const inLooks = looks.filter((l) => l.hotspots.some((h) => h.productId === p.id));
  const available = Object.values(p.stock).some((n) => n > 0);
  const jsonLd = {
    "@context": "https://schema.org", "@graph": [
      { "@type": "Product", name: p.name, description: p.description, sku: p.id, image: [p.colours[0].image, ...p.gallery.map((g) => g.src)].map((s) => SITE_URL + s), color: p.colours[0].name, material: p.material, brand: { "@type": "Brand", name: SITE_NAME },
        offers: { "@type": "Offer", url: `${SITE_URL}/product/${p.id}`, priceCurrency: "GHS", price: (p.price / 100).toFixed(2), itemCondition: "https://schema.org/NewCondition", availability: `https://schema.org/${available ? "InStock" : "OutOfStock"}` } },
      { "@type": "BreadcrumbList", itemListElement: [["Home", "/"], [p.department[0].toUpperCase() + p.department.slice(1), `/${p.department}`], [p.name, `/product/${p.id}`]].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE_URL + path })) },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductTop key={p.id} product={p}>
        <Fold title="Details" open><ul className="grid gap-1">{p.details.map((d) => <li key={d}>{d}</li>)}</ul></Fold>
        <Fold title="Material and care"><p className="mb-2">{p.material}</p><ul className="grid gap-1">{p.care.map((d) => <li key={d}>{d}</li>)}</ul></Fold>
        <Fold title="Delivery"><ul className="grid gap-2">{zones.map((z) => <li key={z.id}><span className="text-ink">{z.name}</span>: {money(z.fee)}, {z.eta}{z.freeOver !== null && `. Free over ${money(z.freeOver)}`}</li>)}</ul></Fold>
        <Fold title="Returns"><p>Unworn pieces with tags can be sent back. <Link className="underline underline-offset-4 text-ink" href="/shipping-returns">Read the returns policy</Link>.</p></Fold>
      </ProductTop>
      {pairs.length > 0 && <section className="pt-24"><div className="wrap flex flex-wrap justify-between items-end gap-x-4 mb-8"><h2 className="display-2">Complete the look</h2>{inLooks[0] && <a className="underlined" href={`/shop-the-look?look=${inLooks[0].id}`}>Seen in {inLooks[0].name} <Icon name="right" size={16} /></a>}</div><div className="rail">{pairs.map((q) => <ProductCard key={q.id} product={q} />)}</div></section>}
      {related.length > 0 && <section className="pt-24"><h2 className="wrap display-2 mb-8">You may also like</h2><div className="rail">{related.map((q) => <ProductCard key={q.id} product={q} />)}</div></section>}
      <RecentlyViewed exclude={p.id} />
    </>
  );
}
