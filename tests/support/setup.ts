import { afterEach, vi } from "vitest";

if (typeof window !== "undefined") {
  // jsdom has no layout, media queries or modal dialogs, so the parts the app relies on are filled in here
  window.matchMedia ??= ((query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => true, onchange: null })) as typeof window.matchMedia;
  window.IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } } as unknown as typeof IntersectionObserver;
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { if (!this.hasAttribute("open")) return; this.removeAttribute("open"); this.dispatchEvent(new Event("close")); };
  const { cleanup } = await import("@testing-library/react");
  afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });
}
vi.mock("next/image", async () => {
  const { createElement } = await import("react");
  return { default: ({ src, alt, onLoad }: { src: string; alt: string; onLoad?: () => void }) => createElement("img", { src, alt, onLoad }) };
});
vi.mock("next/link", async () => {
  const { createElement } = await import("react");
  return { default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => createElement("a", { href, ...rest }, children) };
});
