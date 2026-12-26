import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing } from "@/components/Listing";
import { Lookbook } from "@/components/Lookbook";
import { getCategories, getCollections, getLooks, getProducts } from "@/server/catalog";

type Props = { params: Promise<{ id: string }> };
const find = async (id: string) => (await getCollections()).find((c) => c.id === id);
export const generateStaticParams = async () => (await getCollections()).map(({ id }) => ({ id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find((await params).id);
  return c ? { title: c.name, description: c.description, alternates: { canonical: `/collections/${c.id}` } } : {};
}
export default async function Page({ params }: Props) {
  const c = await find((await params).id);
  if (!c) notFound();
  const [looks, products, categories] = await Promise.all([getLooks(), getProducts(), getCategories()]);
  const own = looks.filter((l) => c.lookIds.includes(l.id));
  return (
    <>
      {own.length > 0 ? <Lookbook looks={own} collections={[]} title={c.name} intro={c.description} /> : <div className="wrap pt-16"><h1 className="display">{c.name}</h1><p className="mt-4 text-muted">{c.description}</p></div>}
      <div className="wrap pt-20"><h2 className="display-2 mb-8">Pieces in {c.name}</h2><Listing products={products.filter((p) => c.productIds.includes(p.id))} categoryNames={Object.fromEntries(categories.map((x) => [x.id, x.name]))} /></div>
    </>
  );
}
