import type { Metadata } from "next";
import { ListingPage } from "@/components/ListingPage";

export const metadata: Metadata = { title: "Women", description: "Women's clothing, footwear and accessories from FORMA.", alternates: { canonical: "/women" } };
export default function Page() {
  return <ListingPage title="Women" intro="Close-fit ribs, cropped leather and long, wide legs." pick={(p) => p.gender.includes("women") || p.gender.includes("unisex")} />;
}
