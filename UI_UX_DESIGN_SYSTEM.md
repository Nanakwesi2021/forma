# UI and UX design system

## Principles
Show the clothes first. White and soft grey, black type, few borders, square corners. Motion explains where things went.

## Tokens (`src/app/globals.css`)
| Token | Value | Use |
|---|---|---|
| `ink` | `#151514` | Text, primary buttons |
| `muted` | `#63635f` | Secondary text |
| `line` | `#dededb` | Hairlines |
| `paper` | `#f6f6f4` | Image tiles |
| `alert` | `#a3271c` | Errors and sold out |
| `--gap` | 18 to 68px | Page margin |
| `--ease` | `cubic-bezier(.2,.76,.2,1)` | All interface motion |

## Type
Helvetica Neue, falling back to Helvetica and Arial, as in the prototype. No web font is loaded.
`display` for page titles, `display-2` for sections, `title-3` for panels, `micro` for counters and labels. Footwear names are bold capitals, as in the reference.

## Motion
| Moment | Behaviour | Time |
|---|---|---|
| Change look or shoe | All items travel one path, then settle | 0.85 to 0.95 s |
| Focus on a model | Neighbours fade and part, centre grows slightly | 0.75 s |
| Panel content | Blur and rise, staggered by row | 0.6 s |
| Shoe explorer | Blur morph in the direction of travel | 0.55 s |
| Drawers and sheets | Slide | 0.45 to 0.5 s |

With reduced motion on, changes are immediate and pins do not pulse.

## Components
Primary button `cta`, outlined `cta-line`, text link `underlined`, icon button `icon-btn` (44px), `round`, `tile`, size and colour radio groups, `Dialog` (drawer or full screen), outfit panel, hotspot card.

## Labels that keep the shop honest
- **Closest match to the piece worn:** the model wears something similar, not identical.
- **Digital colour preview:** the colour was made from another photograph.

## Mobile, 850px and below
The outfit panel becomes a bottom sheet with a 76px peek bar. Hotspot previews open as sheets. Footwear stacks. Product pages gain a sticky add-to-bag bar. Swipe works on looks, shoes and product images.

## Accessibility
Arrow keys move the looks, shoes and wheel; Enter focuses a look; Escape backs out. Size and colour are radio groups. Dialogs trap focus. Look changes are announced. Page titles are the only `h1`.
