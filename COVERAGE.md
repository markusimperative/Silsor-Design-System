# Design system coverage · v1.2.0

Start here before building a control. **Ready** means there is reusable code within the stated scope. **Partial** means the library supplies some behaviour and the host still needs to supply other pieces. **Example** means the catalogue demonstrates a pattern with sample content. **Open** means there is no public implementation of that pattern.

Open the [catalogue](index.html) for individual controls or the fictional [Field journal](workspace.html) to try the five patterns together. The [browser checks](tests/index.html) also run from disk. A passing check covers the named behaviour only.

## Five patterns in the Field journal

| Pattern | Try it | Related rows |
| --- | --- | --- |
| [Application frame](docs/frame.md) | Switch tools, then choose Compact ribbon in Options. Watch the persistent controls as the tools change. | 06, 13 |
| [Adaptive panels](docs/panels.md) and [nested menus](docs/surfaces.md#nested-menu) | Expand Image settings in Edit. Open Options, choose Appearance and press Escape one level at a time. | 04, 07, 08 |
| [Shared preview](docs/surfaces.md#shared-preview) | Open Preview page and press Escape during the entrance. Check that the page stays in place and focus returns. | 14, 16 |
| [Selection and reorder](docs/selection.md) | Filter the list, clear the filter, select two pages and move them together. Cancel a drag before dropping. | 09, 15, 17 |
| [Reading and Find](docs/reader.md) | Scroll across a page boundary, zoom in, visit several matches and clear Find. Check the original reading point. | 12, 20, 21 |

## Reusable controls and examples

| Pattern | Status | What to use | Boundary and verification |
| --- | --- | --- | --- |
| 01 · Theme selection | Ready | [Foundations](ui/foundations.css) · [Examples](index.html#tokens) | Light, dark, system and six accents. Check contrast and status cues in both themes. The host stores preferences. |
| 02 · Basic controls | Ready | [Native controls](docs/controls.md) · [Examples](index.html#controls) | Buttons, switch, range and input. Check keyboard operation, mixed and disabled states. The host owns validation. |
| 03 · Equal-width choices and tabs | Ready | [Segmented control](docs/segmented.md) · [Examples](index.html#segments) | Click, drag, arrows, Home and End. Check one committed change, skip disabled choices and cancel a preview with Escape. |
| 04 · Anchored popover | Ready | [Popover](docs/panels.md#anchored-popover) · [Examples](index.html#panels) | Check flipping, focus return, outside dismissal and nested Escape. Use a modal pattern for isolated tasks. |
| 05 · Type, colour roles, depth and icons | Ready | [Tokens](docs/controls.md#foundations) · [Icons](docs/icons.md) · [Drawings](index.html#icons) | Shared roles, sizing, strokes and eight starter drawings. Check named icon buttons at 16, 18 and 20 px in forced colours. |
| 06 · Mode and format selectors | Partial | [Measured labels](docs/segmented.md) · [Frame](docs/frame.md) | Single row with unequal widths, stretch and reversals. Verify resizing and right-to-left labels. The frame switches tool groups. Multi-row selection remains open. |
| 07 · Mirrored side panels | Ready | [Adaptive height](docs/panels.md#adaptive-height) · [Frame](docs/frame.md) | The frame reserves 200 px on each side on desktop and overlays a panel on narrow screens. Test interrupted opening and a height limit. The host manages tab scroll. |
| 08 · Menus and disclosures | Ready | [Nested menu](docs/surfaces.md#nested-menu) · [Panels](docs/panels.md) | Views stay mounted during forward and back navigation. Verify focus return, height changes and Escape during a nested drag. The host decides when to save edits. |
| 09 · Collections | Partial | [Keyed movement](docs/collection.md) · [Example](index.html#collections) | Sort, filter, remove, duplicate and switch views. Verify focus on hidden items, grid edges and cover separation. The host supplies filter criteria, pinning and rename. |
| 10 · Motion, input and focus | Ready | [Input](docs/input.md) · [Motion](docs/motion.md) · [Example](index.html#input) | Automatic, desktop and touch layouts. Verify focus, jitter, held layout, gesture cancellation, forced colours and reduced motion. |
| 11 · Document setup | Example | [Live margin preview](index.html#segments) | Drag changes the guide. Release updates the values. Real paper layout, spread seams and numbering belong to the host. |
| 12 · Pages and outline | Partial | [Reading position](docs/reader.md) · [Tabs](index.html#segments) | Scroll to a different page and follow its key in the page list. A nested heading or passage outline requires a host document model. |
| 13 · Ribbon and application frame | Ready | [Frame](docs/frame.md) | Switch tool groups without moving the bar, shadow or persistent actions. Try compact mode and a narrow container. The host supplies commands. |
| 14 · Movement between views | Partial | [Shared preview](docs/surfaces.md#shared-preview) | Reverse an opening preview while the source stays in place. Routing and transitions between full application screens belong to the host. |
| 15 · Time range and filters | Partial | [Collections](docs/collection.md) · [Field journal](workspace.html) | The example filters a list and reconciles selection. Check focus after filtering. A two-handle time range remains open. |
| 16 · Modal and preview lifecycle | Ready | [Native dialog](docs/surfaces.md#shared-preview) | Check initial focus, background isolation, cancellation, focus return and the fallback when the source is off screen. The host supplies preview content. |
| 17 · Multiple selection and reorder | Ready | [Selection](docs/selection.md) | Vertical lists support ranges, individual toggles, touch selection and grouped moves. Compare the move buttons and keyboard. Cancel a drag near a scrolling edge. Grid drag and cross-list transfers are outside this module. |
| 18 · Contextual editing | Open | — | Check that changing selection retains disclosure preferences. The example changes appearance across the journal. Choosing tools for a selected object requires a host editor. |
| 19 · Direct manipulation | Open | — | Move and resize a group with guides, temporary bypass and cancellation. List reorder covers vertical movement only. |
| 20 · Status controls, zoom and reading position | Ready | [Reader](docs/reader.md) · [Frame](docs/frame.md) | Check continuous scrolling, pointer zoom, fit width, interruption and restoration by page key. The host computes the word count and stores snapshots. |
| 21 · Find and replace | Partial | [Find](docs/reader.md) | Visit literal matches across inline formatting and pages. Clear to restore zoom and scroll. Replacement, undo and protected content rules belong to the host. |
| 22 · Inline annotations | Open | — | Keep a tag beside wrapped text and compare two revisions without collisions. |
| 23 · Caret and selection | Open | — | Verify proportional caret height and line ends, including native input composition. The reader preserves native selection during zoom. |
| 24 · Interactive canvas | Open | — | Keep nodes, connectors and labels together during interrupted pan and zoom. |
| 25 · Processing and loading | Open | — | Show distinct idle, active and completion feedback with a generic symbol. |

## Keeping this page useful

Keep the row numbers stable. When changing a pattern, update its row, example, [guide](docs/) and [focused check](tests/) together. Record observable behaviour and limitations. Use synthetic data. Keep application internals, assets and user content outside this repository.
