"use client";
/** Last resort: shown when the root layout itself fails, so it cannot rely on any shared styles. */
export default function GlobalError({ reset }: { reset: () => void }) {
  return <html lang="en"><body style={{ fontFamily: "Helvetica, Arial, sans-serif", padding: "18vh 8vw", color: "#151514" }}><h1 style={{ fontWeight: 500 }}>FORMA did not load.</h1><p>Your bag is safe on this device.</p><button onClick={reset} style={{ padding: "16px 28px", background: "#151514", color: "#fff", border: 0, font: "inherit" }}>Try again</button></body></html>;
}
