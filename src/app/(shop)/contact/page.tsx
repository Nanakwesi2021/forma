import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { getContent } from "@/server/catalog";
export const metadata: Metadata = { title: "Contact", alternates: { canonical: "/contact" } };
export default async function Page() {
  const c = await getContent("contact");
  return <div className="wrap pt-[clamp(34px,8vh,96px)] grid lg:grid-cols-2 gap-12"><div><h1 className="display">{c.title}</h1><p className="mt-6 text-lg text-muted max-w-[40ch] leading-normal">{c.body}</p><p className="mt-8">Accra, Ghana</p></div><ContactForm /></div>;
}
