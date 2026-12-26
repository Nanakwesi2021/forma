import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { currentUser } from "@/server/auth";
import { safeNext } from "@/lib/next";
export const metadata: Metadata = { title: "Create an Account", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next), user = await currentUser();
  if (user && !(user.role !== "admin" && next.startsWith("/admin"))) redirect(user.role === "admin" && next === "/account" ? "/admin" : next);
  return <AuthForm mode="register" next={next} />;
}
