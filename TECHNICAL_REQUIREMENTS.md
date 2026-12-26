# Technical requirements

## Stack
| Part | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript | Static pages with on-demand refresh, image optimisation, route handlers |
| Styling | Tailwind CSS 4 plus `src/app/globals.css` | Utilities for layout; plain CSS for the signature interactions |
| Motion | GSAP | One tween moves one position value, which every figure is drawn from |
| State | Zustand with `persist` | Bag, wishlist, outfits and recently viewed |
| Images | sharp, AVIF and WebP | Optimised on request, and used to process admin uploads |

**Not installed, on purpose**
- *Framer Motion:* drawers and sheets use native `<dialog>` and CSS `@starting-style`, so a second animation library would only add weight.
- *Three.js:* there are no 3D models. Add it when genuine assets exist.
- *Supabase and Paystack:* no credentials yet. Both have a single place to plug in, below.

## Structure
```
data/seed/            Catalogue, looks, hotspots, copy and settings (committed)
data/store, uploads   Live edits, orders and uploads (ignored by git)
public/images/        Generated web images
reference/            Original prototype and video, untouched
scripts/assets/       Turns prototype photographs into cut-outs and depth layers
src/app/(shop)/       Storefront pages        src/app/admin/   Admin
src/app/api/          Route handlers          src/components/  Interface
src/lib/              Pure logic, safe in the browser
src/server/           Data, auth, orders, payments (server only)
```

## Boundaries
- `src/server/store.ts` is the only file that knows where data lives. A Supabase adapter implements the same `Store` interface.
- `src/server/payments.ts` is the only payment boundary. It has one provider, `sandbox`, which charges nothing.
- `src/lib/money.ts` lists currencies. Only GHS is enabled. Amounts are whole pesewas.
- Shipping zones carry an `international` flag. West Africa and Worldwide exist as drafts.

## Carousel
`useCarousel` owns one continuous position. Arrows, drag, swipe, keys and autoplay all change it; `render(pos)` writes transforms and opacity straight to the elements, with no React render per frame. Depth of field crossfades between pre-blurred images instead of animating CSS blur.

## Security
- Passwords use scrypt. Sessions are signed, `HttpOnly`, `SameSite=Lax` cookies.
- Prices, discounts, delivery fees and stock are always worked out on the server.
- Writes check the request origin. Sign-in, orders and forms are rate limited, and wrong passwords are also limited per account (in memory, so per process).
- The admin session is tied to the admin password, so changing it signs everyone out.
- Data read back from the browser is checked, and anything invalid is dropped.
- Admin input is validated, and stored asset paths and links must stay on this site.
- Uploads are decoded and re-encoded. Order contact details never appear in a URL.

## Known limits of the local store
One process only. It is for development, not for production traffic.

## Commands
| Command | Does |
|---|---|
| `npm run dev` | Development server on port 3000 |
| `npm run preview` | Production build served on port 3100 |
| `npm run check` | Lint, types and unit tests with coverage |
| `npm test` | Unit and component tests |
| `npm run test:integration` | API tests against port 3100 |
| `npm run test:e2e` | Playwright browser tests. Builds and serves its own copy |
| `npm run typecheck` | TypeScript |
