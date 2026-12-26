# Development progress

## Done and tested
Lookbook, hotspots, outfit panel, footwear, product pages, all 29 storefront pages, search, filters, bag, wishlist, sandbox checkout, order tracking, returns, accounts, admin (below), lookbook editor, metadata, sitemap and mobile layouts.

### Admin sections
| Section | What it does |
|---|---|
| Overview | What needs attention, 14 days of sales, latest orders, change log |
| Sales analytics | 7, 30, 90 days or 12 months, compared with the period before; best sellers, departments, zones, payments, codes; spreadsheet |
| Orders | Find, filter, pack, send, deliver, cancel, tracking, staff notes, mark as paid, packing slip, spreadsheet |
| Returns and refunds | Approve, decline, refund, put back in stock |
| Customers | Accounts and guests, order history, close, reopen or delete an account, spreadsheet |
| Messages | Reply by email, mark as answered, delete |
| Discounts | Percentage or amount, minimum bag, use limit, last day |
| Products | Colours, photographs, videos, sizes, copy, order, publish several at once |
| Inventory | Every size on one page, low and sold-out filters, spreadsheet in and out |
| Categories, Collections | Add, edit, order, delete when unused |
| Photographs and videos | Upload, rename, see where a file is used, delete if unused |
| Lookbook editor, Fashion models | Pins, undo, copy, collections, look order, photographs |
| Shipping, Payments, Banners, Page content | All apply to the shop as soon as you save |

## Built, but waiting on something
| Item | State | Needs |
|---|---|---|
| Product videos | Upload and player work | Real videos |
| Bags, watches, dresses, jewellery | Categories exist | Products and photographs |
| Product angles | Front view, on-model view and eyewear details | More angles, at 2000px or larger |
| Shoe rotation | Carousel only, not called 360 degrees | Spin photography or 3D models |
| Extra currencies and countries | Structure in place, switched off | Exchange rates, carriers |
| Online payment | Simulated, nothing charged | Paystack test keys |
| Pay on delivery | On. Staff mark each order paid once collected | Nothing |

## Placeholder content to replace
- Stock levels, size chart, materials and care, delivery fees and times.
- Discount codes FORMA10, ACCRA50 and SUMMER25 (expired on purpose, for testing).
- Shipping, privacy and terms pages: drafts, marked on the page.
- About page and home page statement.
- Fourteen colours are digital recolours, labelled in the shop. Remove any you do not plan to make.

## Known limits
- Data is stored in local files, which suits one server only.
- No emails are sent, and there is no password reset yet.
- Source product photographs are only 360 to 627px wide, so zoom looks soft.
- Seven hotspots are marked "closest match", because the model wears a slightly different piece.
- There is one admin account, set in `.env.local`. Separate staff accounts need Phase 2.
- Replies to messages open in your own email app.
- Changing the admin password means editing `.env.local` and restarting.

## Log
- **26 December 2026:** code audited; 13 bugs fixed, each with a regression test. Lint, unit, coverage, integration, Playwright and CI set up.
- **26 December 2026:** admin audited and rebuilt.
- **26 December 2026:** Phase 1 built and tested. Prototype and video moved unchanged to `reference/`.
