import type { Metadata } from "next";
import { CheckoutForm } from "@/components/CheckoutForm";
import { currentUser } from "@/server/auth";
import { getPayments, getZones } from "@/server/catalog";
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export default async function Page() {
  const [zones, payments, user] = await Promise.all([getZones(), getPayments(), currentUser()]);
  return <CheckoutForm zones={zones} payments={payments} user={user?.role === "customer" ? user : null} />;
}
