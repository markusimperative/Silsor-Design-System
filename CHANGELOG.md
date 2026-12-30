# Change log

## v1.2.0

The new [Field journal](workspace.html) combines five optional patterns in one offline example.

- [Frame](docs/frame.md) keeps the ribbon, side panel buttons and status controls in place while the document scrolls. A compact ribbon and narrow panel overlays fit smaller spaces.
- [Adaptive panels and nested menus](docs/surfaces.md#nested-menu) support forward and back navigation, changing heights and focus return through each level.
- [Modal preview](docs/surfaces.md#shared-preview) connects an item to a native dialog. Reversing the transition keeps the source in place.
- [Selection](docs/selection.md) adds ranges, touch selection and grouped reorder to vertical [collections](docs/collection.md). The example filters pages by title.
- [Reader](docs/reader.md) adds continuous scrolling, anchored zoom, fit width, reading position snapshots and Find. Clearing Find restores the previous reading point.

Copy the styles and scripts for the patterns you need. Load segmented and panels before frame, and collection before selection. The example supplies the page list, word count and commands. Document editing, replacement and saving remain with the host. See [coverage](COVERAGE.md) for individual limits.

## v1.1.0

- Fixed Escape cancelling a slider drag and closing its menu at once. Filtering and removal now restore focus to the nearest available control.
- Added measured single-row choices, a stretching highlight and smooth reversals. Use `data-sizing="content"` for unequal labels. Equal widths remain the default.
- Matched the side panel entrance and exit timings. Use `data-ss-adaptive` with one inner wrapper for animated height changes.
- Added cover separation and travel, including grid edges and vertical lists. Mark the moving child with `data-ss-cover`. Unmarked items split as a whole.
- Expanded colour, type, spacing, depth, icon and motion guidance. Added optional `ui/input.js` for hybrid input, layout overrides and keyboard focus cues.
- Added [COVERAGE.md](COVERAGE.md), interactive examples and browser checks for the new behaviours.

Upgrade the styles and scripts together. Existing group, tab, popover and collection calls keep their public names. Review customised timings and add the optional attributes above where needed.

## v1.0.0

First public release of the Silsor Design System.

- Light, dark and system themes with six accents and reduced motion.
- Native form controls, segmented choices and tabs with keyboard, pointer and drag support.
- Mirrored 200 px panels, anchored popovers and animated collection changes including duplication.
- An offline catalogue, runnable browser checks, usage guides, design decisions and guidance for coding agents.

Copy the `ui/` folder and the MIT license from this release. The catalogue and checks work directly from the extracted archive.
