import type { Metadata } from "next";
import { ListingPage } from "@/components/ListingPage";

export const metadata: Metadata = { title: "Men", description: "Men's clothing, footwear and accessories from FORMA.", alternates: { canonical: "/men" } };
export default function Page() {
  return <ListingPage title="Men" intro="Boxy tops, wide denim and everything between." pick={(p) => p.gender.includes("men") || p.gender.includes("unisex")} />;
}
