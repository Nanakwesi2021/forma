import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getCollections, getLooks } from "@/server/catalog";

export const metadata: Metadata = { title: "Collections", description: "FORMA looks and pieces, grouped by mood.", alternates: { canonical: "/collections" } };
export default async function Page() {
  const [collections, looks] = await Promise.all([getCollections(), getLooks()]);
  return (
    <div className="wrap pt-[clamp(34px,7vh,84px)]">
      <h1 className="display mb-14">Collections</h1>
      <div className="grid gap-16">
        {collections.map((c) => (
          <Link key={c.id} href={`/collections/${c.id}`} className="group grid md:grid-cols-[1fr_1.7fr] gap-6 items-end">
            <div><h2 className="display-2">{c.name}</h2><p className="mt-3 text-muted max-w-[36ch] leading-normal">{c.description}</p><span className="underlined mt-4">See the collection</span></div>
            <div className="bg-paper h-[clamp(300px,46vw,620px)] flex justify-center overflow-hidden pt-8 md:order-none -order-1">
              {looks.filter((l) => c.lookIds.includes(l.id)).slice(0, 3).map((l) => <Image key={l.id} src={l.model.image} alt={l.model.alt} width={620} height={1330} sizes="30vw" className="h-full w-auto -mx-[1.5%] transition-transform duration-700 group-hover:scale-[1.02] object-contain" />)}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
