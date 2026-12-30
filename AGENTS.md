# Working on the Silsor Design System

Check [COVERAGE.md](COVERAGE.md) for what is implemented, demonstrated or still open. Start with [PRINCIPLES.md](PRINCIPLES.md) and the component table in [README.md](README.md). Read [DECISIONS.md](DECISIONS.md) for the reasoning behind an existing interaction.

## Choose a place to edit

- Shared colours, typography, spacing and durations live in `ui/foundations.css`. Components use role-based `--ss-*` properties.
- Native controls use `ui/controls.css`. The optional `ui/input.js` owns document input and focus preferences. Each other module has a script and a stylesheet. See the matching file in `docs/` for markup and interaction contracts.
- [Frame](docs/frame.md) uses segmented and panels for the ribbon and panel slots. [Surfaces](docs/surfaces.md) handles nested menus and modal previews. [Selection](docs/selection.md) uses collection for list movement. [Reader](docs/reader.md) owns scrolling, zoom and Find.
- [Inspector](docs/inspector.md) chooses the visible controls. [Text anchor](docs/text-anchor.md) reports native text geometry. [Annotations](docs/annotations.md) presents host ranges and choices. [Outline](docs/outline.md) follows stable keys. [Activity](docs/activity.md) reports host state. See [the journal bindings](catalogue/review.js) for how they work together.
- Keep sample text and variants fictional. Leave document storage, content generation, permissions and binding to application data outside the reusable controls. Preserve native selection and composition when testing new writing surfaces.
- Use `index.html` for individual controls and [workspace.html](workspace.html) for the fictional Field journal. Load controls directly from `ui/`. Keep example content, commands and host state in `catalogue/`.
- Keep page keys stable between the selection list and the reader. A change in the reading position can update an indicator without triggering another scroll. After changing page order, refresh the reader and check any active query.
- The examples run from disk using relative URLs. Retain the zero-install workflow. Use plain scripts and the shared `window.Silsor` namespace. Avoid a new dependency for a single control.

## Change checklist

1. Identify the nearest existing pattern. State the expected behaviour for activation, interruption, cancellation and reduced motion.
2. Preserve public names, roles, keyboard paths, focus and stable dimensions. Use unique IDs. Avoid creating a second state store when a native control already owns the value.
3. Edit the implementation, coverage row, example, usage guide and focused test together. Keep row numbers stable. Add checks in the matching `tests/` script or in `tests/checks.js` for the shared controls. Document any change that requires consumers to update their markup.
4. Open `tests/index.html` in a browser. Wait for `document.body.dataset.result` to equal `pass` or `fail`. Inspect any failed row. Run the [manual checks](docs/motion.md#manual-checks), including at 390 px and desktop widths. Check nested Escape, filtering a focused item, forced colours and interruption with reduced motion. Report what you actually tested.
5. Check `git diff --check` and review new files. The full tree and its history are public. Use original synthetic examples. Exclude credentials, local paths, private repositories, real documents, brand assets and generated application bundles.

## Example request

“Add a third tab to the panel demonstration. Reuse the segmented control. Preserve the active page and the panel width when switching by click, drag or keyboard. Verify focus, Escape during drag and reduced motion. Update the example and its check.”

## Releases

Read [CHANGELOG.md](CHANGELOG.md) for the current public version. Pin dependencies on this library to a reviewed tag in consuming projects. Publishing a release and updating a consuming application are separate operations.
