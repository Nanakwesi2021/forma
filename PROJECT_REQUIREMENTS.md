# Project requirements

FORMA is an interactive fashion shop based in Accra. Customers browse styled looks on full-length models, tap a garment to shop it, and buy single pieces or the whole outfit.

## Direction
The reference video (`reference/reference-video.mp4`) and the original prototype (`reference/prototype/`) set the visual direction. The site keeps the prototype's wordmark, type, palette, photography, six looks, 19 products and prices.

## What the reference shows, and where it is

| Time in video | Behaviour | Built in |
|---|---|---|
| 0 to 5 s | Sharp centre model, neighbours smaller and softer with distance | `Lookbook.tsx` |
| 0 to 5 s | "View" cursor that trails the pointer | `Lookbook.tsx` |
| 0 to 5 s | Numbered progress track with a wide active segment, plus play | `Lookbook.tsx` |
| 1 to 2 s | Click the centre model: others fade, title changes, numbered pins | `Lookbook.tsx` |
| 2 to 5 s | "In this look" rows blur in one after another | `OutfitPanel.tsx` |
| 6 to 8 s | Shoes tilt along a visible arc, with a wheel to drag | `Footwear.tsx` |
| 8 to 13 s | Full-screen shoe view with a blur morph between shoes | `Footwear.tsx` (`Explorer`) |
| 14 to 15 s | Centred statement, then a full-width eyewear image | home page |

The reference also shows a 10 percent bundle discount. That is a pricing decision, so it was not added. Discount codes are in place.

## Scope by phase
- **Phase 1 (this delivery):** storefront, bag, sandbox checkout, accounts, admin and lookbook editor on a local data store.
- **Phase 2:** Supabase, Paystack test mode, order email, real photography and content sign-off.
- **Phase 3:** live payments, more currencies, international shipping, launch.

## Rules that stay in force
No live payments, no production deploy, no secrets in the repository, no unrelated stock imagery, and no simulated rotation presented as 360-degree photography.
