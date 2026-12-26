import type { Metadata } from "next";
import { WishlistView } from "@/components/WishlistView";
import { getLooks } from "@/server/catalog";
export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };
export default async function Page() {
  const looks = await getLooks();
  return <WishlistView images={Object.fromEntries(looks.map((l) => [l.id, l.model.image]))} />;
}
