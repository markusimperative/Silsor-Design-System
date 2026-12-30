# Design system coverage · v1.1.0

Start here before building a control. **Ready** means there is reusable code within the stated scope. **Partial** means the library supplies some behaviour and the host still needs to supply other pieces. **Example** means the catalogue demonstrates a pattern with sample content. **Open** means there is no public implementation of that pattern.

The [catalogue](index.html) and [browser checks](tests/index.html) run from disk. The guide for each component includes its markup and edge cases. A passing check covers the named behaviour only.

## Reusable controls and examples

| Pattern | Status | What to use | Boundary and verification |
| --- | --- | --- | --- |
| 01 · Theme selection | Ready | [Foundations](ui/foundations.css) · [Examples](index.html#tokens) | Light, dark, system and six accents. Check contrast and status cues in both themes. The host stores preferences. |
| 02 · Basic controls | Ready | [Native controls](docs/controls.md) · [Examples](index.html#controls) | Buttons, switch, range and input. Check keyboard operation, mixed and disabled states. The host owns validation. |
| 03 · Equal-width choices and tabs | Ready | [Segmented control](docs/segmented.md) · [Examples](index.html#segments) | Click, drag, arrows, Home and End. Check one committed change, skip disabled choices and cancel a preview with Escape. |
| 04 · Anchored popover | Ready | [Popover](docs/panels.md#anchored-popover) · [Examples](index.html#panels) | Check flipping, focus return, outside dismissal and nested Escape. Use a modal pattern for isolated tasks. |
| 05 · Type, colour roles, depth and icons | Ready | [Tokens](docs/controls.md#foundations) · [Icons](docs/icons.md) · [Drawings](index.html#icons) | Shared roles, sizing, strokes and eight starter drawings. Check named icon buttons at 16, 18 and 20 px in forced colours. |
| 06 · Mode and format selectors | Partial | [Measured labels](docs/segmented.md) · [Example](index.html#segments) | Single row with unequal widths, stretch and reversals. Verify resizing and right-to-left labels. Multi-row travel and coordinated screen changes remain open. |
| 07 · Mirrored side panels | Ready | [Adaptive height](docs/panels.md#adaptive-height) · [Example](index.html#panels) | 200 px panels with independent entrance, exit and height. Test interrupted opening and a height limit. The host reserves the slot and manages tab scroll. |
| 08 · Menus and disclosures | Partial | [Panels](docs/panels.md) · [Example](index.html#panels) | One popover and expanding content. Escape cancels a nested drag first. Multi-step history and pending form edits remain with the host. |
| 09 · Collections | Partial | [Keyed movement](docs/collection.md) · [Example](index.html#collections) | Sort, filter, remove, duplicate and switch views. Verify focus on hidden items, grid edges and cover separation. Cross-group pinning, headings and inline rename are outside this module. |
| 10 · Motion, input and focus | Ready | [Input](docs/input.md) · [Motion](docs/motion.md) · [Example](index.html#input) | Automatic, desktop and touch layouts. Verify focus, jitter, held layout, gesture cancellation, forced colours and reduced motion. |
| 11 · Document setup | Example | [Live margin preview](index.html#segments) | Drag changes the guide. Release updates the values. Real paper layout, spread seams and numbering belong to the host. |
| 12 · Pages and outline | Example | [Shared selection](index.html#segments) | Choose page two and switch tabs. The two examples share selection. Following a reading position and nesting entries remain open. |

## Open patterns

These are candidates for a guide or an independent example. Entries describe observable outcomes, with no dependency on a particular application.

| Pattern | A useful first check |
| --- | --- |
| 13 · Ribbon and application frame | Switch tools without shifting the bar, its shadow or the persistent actions. |
| 14 · Movement between views | Open a thumbnail and reverse the transition while the same content remains visible. |
| 15 · Time range and filters | Drag two handles or the interval. Cancel without committing a filter. |
| 16 · Modal and preview lifecycle | Verify initial focus, background isolation, cancellation and restoration. |
| 17 · Multiple selection and reorder | Compare keyboard ranges, touch selection and a cancelled drag near a scrolling edge. |
| 18 · Contextual editing | Change the selection without losing a disclosure preference or moving unrelated controls. |
| 19 · Direct manipulation | Move and resize a group with guides, temporary bypass and cancellation. |
| 20 · Status controls, zoom and reading position | Change zoom while scrolling and verify that the intended point stays anchored. |
| 21 · Find and replace | Visit matches and cancel to restore the previous reading position. |
| 22 · Inline annotations | Keep a tag beside wrapped text and compare two revisions without collisions. |
| 23 · Caret and selection | Verify proportional caret height and line ends, including native input composition. |
| 24 · Interactive canvas | Keep nodes, connectors and labels together during interrupted pan and zoom. |
| 25 · Processing and loading | Show distinct idle, active and completion feedback with a generic symbol. |

## Keeping this page useful

When changing a pattern, update its row, example, [guide](docs/) and [focused check](tests/checks.js) together. Record observable behaviour and limitations. Use synthetic data. Keep application internals, assets and user content outside this repository. For a new pattern, start with the smallest example that shows the interaction, then extract code if the behaviour repeats.
