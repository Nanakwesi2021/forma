"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main id="main" className="wrap grid content-center justify-items-start gap-6 min-h-[70vh]"><h1 className="display-2">This page did not load.</h1><p className="text-muted">Your bag is safe. Try again, or go back to the home page.</p><div className="flex gap-3"><button className="cta w-auto!" onClick={reset}>Try again</button>{/* a full reload, on purpose: it clears whatever state caused the error */}
    {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
    <a href="/" className="cta cta-line w-auto!">Home</a></div></main>;
}
