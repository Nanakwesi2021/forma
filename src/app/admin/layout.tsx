import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { ConfirmHost } from "@/components/admin/Confirm";
import { todo } from "@/server/admin";
import { currentUser } from "@/server/auth";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if ((await currentUser())?.role !== "admin") redirect("/login?next=/admin");
  return <div className="flex-1 lg:grid lg:grid-cols-[232px_minmax(0,1fr)]"><AdminNav badges={await todo()} /><main id="main" className="px-[clamp(18px,3vw,48px)] py-8 min-w-0 relative overflow-x-clip">{children}</main><ConfirmHost /></div>;
}
