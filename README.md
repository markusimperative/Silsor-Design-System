# Silsor Design System

A small set of browser controls for document interfaces. Drag a switch to preview margins, open a panel without moving the page, or watch a duplicate emerge from its source.

[Coverage and limitations](COVERAGE.md) · [Field journal](workspace.html) · [Try the catalogue](https://markusimperative.github.io/Silsor-Design-System/) · [Run browser checks](https://markusimperative.github.io/Silsor-Design-System/tests/) · [Interaction principles](PRINCIPLES.md) · [Guidance for coding agents](AGENTS.md)

![Pages, Navigation and margin controls around an illustrated sample page](catalogue/preview.png)

## New in v1.2.0

Open [Field journal](workspace.html) to try five patterns together in a fictional illustrated document.

1. Switch Text, Layout and View in the [stationary ribbon](docs/frame.md). The Pages and Edit buttons stay in place.
2. Expand Image settings in Edit, then visit Appearance in Options. The [panels](docs/panels.md) and [nested menu](docs/surfaces.md#nested-menu) adapt to their content.
3. Open [Preview page](docs/surfaces.md#shared-preview) and press Escape to return to the same page.
4. Filter the list, clear the filter and [move selected pages](docs/selection.md) together with the grips or move buttons.
5. [Scroll, zoom and find](docs/reader.md) a phrase. Clear the query to return to the original reading position.

The [coverage index](COVERAGE.md) distinguishes reusable behaviour from examples. The [change log](CHANGELOG.md) covers the upgrade.

## Start in a minute

Download a [tagged release](https://github.com/markusimperative/Silsor-Design-System/releases) or clone this repository. Open `index.html` in a recent browser. The components, artwork and examples run offline. Links to GitHub need an internet connection.

Copy the [ui](ui/) folder and [LICENSE](LICENSE) into your project. Load the foundations first and include the files for your chosen components. Try this in a page beside the folder.

```html
<!doctype html>
<html lang="en" data-tone="system" data-accent="blue">
<meta charset="utf-8">
<title>Choose a view</title>
<link rel="stylesheet" href="ui/foundations.css">
<link rel="stylesheet" href="ui/segmented.css">
<script defer src="ui/segmented.js"></script>

<div id="view" class="ss-segmented" role="group" aria-label="View" style="max-width: 200px">
  <button type="button" aria-pressed="true">Grid</button>
  <button type="button" aria-pressed="false">List</button>
</div>
<output id="choice">Grid</output>
<script>
  const group = document.getElementById('view')
  group.addEventListener('ss-change', event => {
    document.getElementById('choice').value = group.children[event.detail.index].textContent
  })
</script>
</html>
```

## Find the right piece

| Task | Guide | Files in `ui/` |
| --- | --- | --- |
| Set colour, type, spacing and timing | [Foundations](docs/controls.md#foundations) | [foundations.css](ui/foundations.css) |
| Draw an icon or choose a size | [Icons](docs/icons.md) | [foundations.css](ui/foundations.css) |
| Follow the last input method and control keyboard focus | [Input and focus](docs/input.md) | [input.js](ui/input.js) and [controls.css](ui/controls.css) |
| Use a button, input, switch or range | [Controls](docs/controls.md) | [controls.css](ui/controls.css) |
| Switch a panel or select a value | [Segmented control](docs/segmented.md) | [segmented.css](ui/segmented.css) and [segmented.js](ui/segmented.js) |
| Open a side panel or anchored popover | [Panels](docs/panels.md) | [panels.css](ui/panels.css) and [panels.js](ui/panels.js) |
| Filter, move, remove or duplicate items | [Collections](docs/collection.md) | [collection.css](ui/collection.css) and [collection.js](ui/collection.js) |
| Keep a ribbon and status controls around a scrolling page | [Application frame](docs/frame.md) | [frame.css](ui/frame.css) and [frame.js](ui/frame.js) with segmented and panels |
| Navigate nested views or expand a preview into a dialog | [Menus and previews](docs/surfaces.md) | [surfaces.css](ui/surfaces.css) and [surfaces.js](ui/surfaces.js) |
| Select and reorder rows together | [Selection](docs/selection.md) | [selection.css](ui/selection.css) and [selection.js](ui/selection.js) with collection |
| Follow a page, zoom or visit text matches | [Reader](docs/reader.md) | [reader.css](ui/reader.css) and [reader.js](ui/reader.js) |
| Decide what moves and what stays still | [Motion and accessibility](docs/motion.md) | [Principles](PRINCIPLES.md) and [decisions](DECISIONS.md) |

The JavaScript loads as classic scripts. It shares a single `window.Silsor` namespace. There are no runtime packages, external fonts, analytics or build steps. Use a current browser with CSS nesting, `light-dark()`, Pointer Events and Web Animations support. The catalogue uses its own synthetic data and original illustrations. Applications supply their own documents, storage and business logic.

## Change and verify

1. Edit the control in `ui/`. Use it in [index.html](index.html) or [workspace.html](workspace.html). The [catalogue](catalogue/) folder holds example content and page styling.
2. Update the [coverage index](COVERAGE.md) and corresponding guide. Add a focused check in [tests](tests/).
3. Open [tests/index.html](tests/index.html). The checks run on load and report failures individually. Try the [manual checks](docs/motion.md#manual-checks) with a keyboard and a touch screen.
4. For a release, review the public files, update the version label and [change log](CHANGELOG.md), and tag the tested commit. Consumers can keep using an earlier tag. The live catalogue follows the root of `main`.

## License

[MIT](LICENSE) © 2026 markusimperative. Keep the copyright and permission notice with copies or substantial portions of the software. This repository contains the standalone design system and examples. Silsor application code, private documents, wordmark artwork and logo assets are outside this distribution.
