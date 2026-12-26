import type { Metadata } from "next";
import { ListingPage } from "@/components/ListingPage";

export const metadata: Metadata = { title: "Clothing", description: "All FORMA clothing.", alternates: { canonical: "/clothing" } };
export default function Page() {
  return <ListingPage title="Clothing" intro="Tops, outerwear, trousers and denim." pick={(p) => p.department === "clothing"} />;
}
