import type { Metadata } from "next";
import { ListingPage } from "@/components/ListingPage";

export const metadata: Metadata = { title: "New Arrivals", description: "New clothing, footwear and eyewear from FORMA.", alternates: { canonical: "/new" } };
export default function Page() {
  return <ListingPage title="New Arrivals" intro="The latest pieces, straight from the studio." pick={(p) => p.isNew} />;
}
