import Link from "next/link";
export default function NotFound() {
  return <main id="main" className="wrap grid content-center justify-items-start gap-6 min-h-[70vh]"><h1 className="display">Not here.</h1><p className="text-lg text-muted">This page has moved or never existed.</p><Link href="/shop-the-look" className="cta w-auto!">Shop the looks</Link></main>;
}
