# Testing report

26 December 2026. Production build (`next build`, then `next start`), using a separate data folder.

## The test setup
| Layer | Tool | Where | Run it |
|---|---|---|---|
| Lint | ESLint with the Next.js, React and TypeScript rules | whole project | `npm run lint` |
| Types | TypeScript, strict | shop and tests | `npm run typecheck` |
| Unit and component | Vitest, Testing Library, mocks | `tests/unit` | `npm test` |
| Coverage | V8, with minimums that fail the run | `src/lib`, `src/server` | `npm run test:coverage` |
| Integration | Node test runner against a real server | `tests/integration` | see below |
| End to end | Playwright, desktop and phone | `tests/e2e` | `npm run test:e2e` |
| Regression | One test per bug, written to fail first | `tests/unit/regressions*` | part of `npm test` |
| CI | GitHub Actions | `.github/workflows/ci.yml` | every push to main and every pull request |

`npm run check` runs lint, types and coverage together. For integration tests, start `FORMA_DATA_DIR=data/test npm run preview` first, then run `npm run test:integration`.

**Mocks** are used only at the edges: network calls, Next.js cookies, the payment provider and blocked browser storage. Data rules run against a real store in a temporary folder.

**Working test-first:** write a failing test in `tests/unit/regressions*`, see it fail, fix the code, see it pass.

## Results
| Check | Result |
|---|---|
| Lint | 0 errors, 0 warnings |
| Types and production build | Pass |
| Unit and component tests | 80 of 80 pass |
| Coverage | 95% statements, 87% branches, 95% functions, 98% lines |
| Integration tests | 27 of 27 pass |
| Playwright tests | 29 of 29 pass, in Chrome on this computer. The first run found two real bugs, described below |
| CI workflow | Written. **Not run yet**; it starts once the project is on GitHub |
| Layout by hand: 14 shop pages at 8 widths, 18 admin pages at 4 widths | No sideways scroll |
| Production dependencies | 0 known vulnerabilities |

## Checked by hand in the browser (Chromium)
- **Lookbook:** mouse drag, arrows, keys, looping both ways, autoplay, focus mode, collection tabs, pins, hotspot card, add to bag.
- **Outfit panel:** remove, put back, replace, totals, missing-size warning, add full look, save, shared link restoring swapped and removed pieces.
- **Footwear:** wheel by keyboard, arrows, colour, size, explorer, blur morph, thumbnails.
- **Product page:** colour, zoom, size guide suggestion, sticky bar, buy now.
- **Shop:** filters together, price, sort, search suggestions, results.
- **Checkout:** seven field errors, expired code, valid code, delivery fee, confirmation, bag cleared.
- **Mobile, 375px, simulated touch:** one look per swipe, vertical scroll ignored, sheet opens by drag and closes, hotspot sheet.
- **Admin, every section through its own forms and buttons:**
  - Products: edit, copy, add from library, publish, reorder, bulk draft, delete, unsaved-changes prompt.
  - Inventory: edit, save, spreadsheet import with bad rows skipped, undo, filters.
  - Orders and returns: packed to delivered, tracking and notes, cancel, approve, refund with restock.
  - Customers and messages: details, close and reopen an account, answer, delete.
  - Discounts, shipping, payments, banners, page content, categories, collections, models: add or edit, and the effect in the shop.
  - Library: upload, usage, delete.
  - Lookbook editor: pins by mouse and keyboard, undo, unsaved prompt, copy, collections, order, delete.

## Performance, home page at 1440 × 900
Measured in the browser on this computer, not with Lighthouse.
| Measure | Value |
|---|---|
| Largest contentful paint | 0.9 s |
| Layout shift | 0.0003 |
| Total blocking time | 0 ms |
| Frame rate, looks and shoes | 60 fps |
| JavaScript transferred | 218 KB |

## Bugs found by the first Playwright run
- **Filter panel layout was broken:** the checkboxes were stacked on top of each other at the edge. Earlier checks had clicked them by script and never looked. The test now also checks that every choice has its own space.
- **The buy bar on product pages** did not appear after a fast scroll past the main button.
- Two failures were faults in the tests: one pressed a key before the page was ready, and one counted size menus as search results.

Every drawer, dialog and form was then checked by eye on desktop, and the main ones at phone size.

## Bugs found and fixed in the code audit
Each has a regression test that failed before the fix.

**Security**
- Password guessing could dodge the limit by faking the sender's address. There is now a limit per account.
- Changing the admin password left old admin sessions signed in.
- Spaces at the ends of a password were silently removed.
- A request with the origin "null" caused a server error instead of being refused.

**Orders and data**
- If the browser blocked storage, a successful order was reported as failed, inviting a second one.
- A photograph used in a past order could be deleted.
- Two identical pieces in one outfit were not checked against stock together.
- Hiding every look crashed the home page. One must now stay live.

**Interface**
- Damaged saved data in the browser broke every page.
- Saved outfits opened the original look, not the saved pieces.
- The bag count included pieces no longer sold.
- Closing a pin's card lost the keyboard position.
- An empty lookbook crashed instead of showing nothing.

## Bugs found and fixed in the admin audit
- New shipping zones never applied, and the browser chose which delivery fee was charged. The region now decides, on the server.
- Saving stock overwrote sales made while the page was open. Edits now fail safely if the figure has moved.
- Refunded returns never went back into stock, and cancelled orders still counted as paid.
- Deleting a product left it listed in collections and pairings.
- Saving a form could reopen its "unsaved changes" prompt, and a quick reopen could close the new form.

## Bugs found and fixed while testing the shop
Arrow keys on the lookbook also spun the hidden shoe explorer; sideways scroll on phones from the footer logo; filter panel lost focus and typed prices; washed black filed under grey; one swipe skipped several looks; hotspot sheet hidden behind the outfit bar; blank centre model while its photograph decoded.

## Not tested
- Lighthouse, because Chrome cannot start in the sandbox these checks ran in. Run it against `npm run preview`.
- Real phones and tablets, Safari and Firefox.
- Screen readers. Labels and roles are in place but have not been heard.
- The reduced-motion setting. The code is written, but the setting was not switched on in a test.
- Printing the packing slip on paper, and opening the downloaded spreadsheets in Excel.
- The database design in `DATABASE_SCHEMA.md`.
