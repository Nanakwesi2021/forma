import type { Metadata } from "next";
import { ListingPage } from "@/components/ListingPage";

export const metadata: Metadata = { title: "Unisex", description: "Unisex pieces from FORMA.", alternates: { canonical: "/unisex" } };
export default function Page() {
  return <ListingPage title="Unisex" intro="Cut to be shared." pick={(p) => p.gender.includes("unisex")} />;
}
