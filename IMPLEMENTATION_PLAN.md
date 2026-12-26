# Implementation plan

## Audit of the prototype
A single page in plain HTML, CSS and JavaScript: six looks, 18 garments and shoes, one pair of sunglasses, a bag in local storage and slide-in panels.

**Kept:** wordmark, type, palette, all photography, look names and pairings, product names, prices and descriptions, swipe and arrow keys, focus mode, "In this look", footwear and eyewear sections.

**Problems found, and what was done**
| Problem | Fix |
|---|---|
| Models used multiply blending, so overlapping figures showed through each other | Transparent cut-outs made from the same photographs |
| Hotspots used the same three positions on every model | Positions measured per garment, stored as percentages |
| Items jumped sides at the loop seam | One continuous position, with a fade before the seam |
| CSS blur animated on large images | Pre-blurred layers that crossfade |
| No drag follow-through; a swipe only changed the look on release | Figures follow the pointer, then snap |
| Pressing "Add full look" needed a second panel | Sizes are chosen in the outfit panel |
| Missing against the video: view cursor, autoplay, numbered pins, arc and wheel, blur morph, statement section | Built |
| No pages, checkout, accounts, search page, filters or admin | Built |

## Phase 1 (complete)
Audit, architecture, assets, design system, lookbook, hotspots, outfit panel, footwear, product pages, bag and wishlist, checkout, accounts, admin, mobile, testing.

## Phase 2: real services
1. Create the Supabase project, run `DATABASE_SCHEMA.md`, write the `Store` adapter, import the seed data.
2. Move sign-in to Supabase Auth, with email verification and password reset.
3. Move uploads to Supabase Storage.
4. Add Paystack in test mode: server-side start, webhook with signature check, card and Mobile Money.
5. Order and return emails.
6. Replace placeholder data: stock, size chart, materials, delivery fees, policies.

## Phase 3: launch
Live keys after approval, monitoring, a shared rate limiter, more currencies, international zones.
