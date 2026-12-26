import type { Metadata } from "next";
import { ListingPage } from "@/components/ListingPage";

export const metadata: Metadata = { title: "Accessories", description: "FORMA eyewear and accessories.", alternates: { canonical: "/accessories" } };
export default function Page() {
  return <ListingPage title="Accessories" intro="The finishing pieces." pick={(p) => p.department === "accessories"} />;
}
