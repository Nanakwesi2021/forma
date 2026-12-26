import { notFound } from "next/navigation";
import { Analytics } from "@/components/admin/Analytics";
import { Inventory } from "@/components/admin/Inventory";
import { LookbookEditor } from "@/components/admin/LookbookEditor";
import { Media } from "@/components/admin/Media";
import { LibraryProvider } from "@/components/admin/MediaPicker";
import { Orders, Returns } from "@/components/admin/Orders";
import { Customers, Messages } from "@/components/admin/People";
import { ResourceEditor } from "@/components/admin/ResourceEditor";
import { SECTIONS } from "@/components/admin/schema";
import { mediaUsage } from "@/server/admin";
import { currentUser, publicUser } from "@/server/auth";
import { usesOf } from "@/server/orders";
import { store } from "@/server/store";
import type { TableName } from "@/lib/types";

type Row = Record<string, unknown>;
export default async function Page({ params, searchParams }: { params: Promise<{ section: string }>; searchParams: Promise<{ order?: string; look?: string }> }) {
  const { section } = await params, q = await searchParams, s = SECTIONS.find((x) => x.id === section);
  if (!s) notFound();
  // the layout also checks, but pages can render on their own during client navigation
  if ((await currentUser())?.role !== "admin") return null;
  const [products, looks, models, categories, collections, orders, inventory, uploads, usage] = await Promise.all([store.list("products"), store.list("looks"), store.list("models"), store.list("categories"), store.list("collections"), store.list("orders"), store.list("inventory"), store.list("media"), mediaUsage()]);
  const known = new Set(uploads.map((m) => m.src)), isVideo = (src: string) => /\.(mp4|webm)$/.test(src);
  const media = [...uploads.reverse().map((m) => ({ ...m, used: usage.get(m.src) ?? [] })), ...[...usage].filter(([src]) => !known.has(src)).map(([src, used]) => ({ id: src, src, kind: isVideo(src) ? "video" as const : "image" as const, name: src.split("/").at(-1)!.replace(/\.\w+$/, "").replaceAll("-", " "), createdAt: "", used, builtIn: true }))];
  const options = { products: products.map((p) => ({ value: p.id, label: p.name })), looks: looks.map((l) => ({ value: l.id, label: l.name })), models: models.map((m) => ({ value: m.id, label: m.name })), categories: categories.map((c) => ({ value: c.id, label: c.name, department: c.department })) };
  /** Columns that are worked out rather than stored. Saving ignores them. */
  const extra: Record<string, (r: Row) => Row> = {
    products: (r) => ({ stock: Object.values(inventory.find((i) => i.id === r.id)?.stock ?? {}).reduce((a, b) => a + b, 0) }),
    categories: (r) => ({ products: products.filter((p) => p.category === r.id).length }),
    collections: (r) => ({ looks: (r.lookIds as string[]).length, products: (r.productIds as string[]).length }),
    models: (r) => ({ looks: looks.filter((l) => l.modelId === r.id).map((l) => l.name).join(", ") || "None" }),
    discounts: (r) => ({ uses: usesOf(String(r.id), orders) }),
  };
  const view = async () => {
    switch (s.id) {
      case "lookbook": return <LookbookEditor looks={looks.sort((a, b) => a.order - b.order)} models={models} products={products} collections={collections} start={q.look} />;
      case "inventory": return <Inventory rows={inventory} products={products} />;
      case "analytics": return <Analytics sales={orders.map(({ id, createdAt, status, paymentStatus, total, discount, discountCode, zone, paymentMethod, email, lines }) => ({ id, createdAt, status, paymentStatus, total, discount, discountCode, zone, paymentMethod, email, lines: lines.map(({ productId, name, qty, price }) => ({ productId, name, qty, price })) }))} products={products.map(({ id, department }) => ({ id, department }))} />;
      case "orders": return <Orders key={q.order} rows={orders.reverse()} focus={q.order} />;
      case "returns": return <Returns rows={(await store.list("returns")).reverse()} orders={orders} />;
      case "customers": return <Customers users={(await store.list("users")).map(publicUser)} orders={orders.reverse()} />;
      case "messages": return <Messages rows={(await store.list("messages")).reverse()} />;
      case "media": return <Media rows={media} />;
      default: return <ResourceEditor key={s.id} sectionId={s.id} rows={((await store.list(s.table as TableName)) as unknown as Row[]).map((r) => ({ ...r, ...extra[s.id]?.(r) }))} options={options} />;
    }
  };
  return <LibraryProvider value={media.map(({ src, kind, name }) => ({ src, kind, name }))}><h1 className="display-2">{s.title}</h1>{s.note && <p className="text-muted mt-2">{s.note}</p>}<div className="mt-8">{await view()}</div></LibraryProvider>;
}
