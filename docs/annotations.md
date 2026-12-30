# Margin notes and reviews

Open [Field journal](../workspace.html#review) and select **Review 2**. Compare the two phrasings with **Original**. The words in the journal stay in place.

Load [foundations.css](../ui/foundations.css), [controls.css](../ui/controls.css), the [reader](reader.md), [annotations.css](../ui/annotations.css) and [annotations.js](../ui/annotations.js). Include [text-anchor.js](../ui/text-anchor.js) for precise text fragments across inline elements and paragraphs. A simple text range also works with native client rectangles alone.

## Attach a passage

Mount the reader before creating the ranges. Its wrapper changes the parent of the content stack. Give the reader a fixed height, no padding and a keyboard focus target.

```html
<section class="ss-reader" id="journal" tabindex="0" aria-label="Journal" style="height: 420px">
  <div data-ss-content>
    <article data-key="shore"><p>The light flickered.</p></article>
  </div>
</section>
```

```js
const view = document.getElementById('journal')
const reader = Silsor.reader(view)
const notes = Silsor.annotations(view)
const text = view.querySelector('[data-key="shore"] p').firstChild
const range = new Range()
range.setStart(text, 4)
range.setEnd(text, 9)
let items = [{
  id: 'shore-lamp', label: 'Review 1', number: 1, range,
  text: 'Which light did we see?',
  variants: ['lamp', 'harbour light']
}]
notes.set(items)
view.addEventListener('ss-annotation', ({detail}) => {
  if (detail.action === 'remove') {
    items = items.filter(item => item.id !== detail.id)
    notes.set(items)
  }
})
```

Supply a unique string `id`, a short accessible `label`, a nonempty native `range` inside the stack and a plain-text comment in `text`. Omit `variants` for a note. A nonempty array of strings turns the note into a review. Supply an optional short `number` to keep a compact marker stable across reorders and removals. Otherwise markers use their one-based position in the array.

## Interaction contract

| Call | Result |
| --- | --- |
| `notes.set(items)` | Replace the list. Retain the active item by ID when possible. Use an empty array to clear all tags. |
| `notes.open(id)` | Focus the review panel. For an [outline](outline.md) visit, call `reader.reveal(item.range)` first. The panel waits until the passage enters view. |
| `notes.close()` | Cancel a pending visit or close the active panel and return focus to the tag. |
| `notes.refresh()` | Measure again after changing range endpoints or layout outside the observed stack. Scroll, zoom, stack changes and resizing update automatically. |
| `notes.destroy()` | Disconnect the observers and remove this reader's layer and highlights. Call this before destroying the reader. |

The viewport emits a bubbling `ss-annotation` event with `{id, action, variant}`. Opening emits `open`. Escape, the close control, leaving the passage or focusing outside emits `close`. **Done** and **Remove** dismiss the panel and emit only `done` or `remove`. The host decides whether to persist, resolve or delete a note.

Reviews begin with the first variant. Previous and Next wrap. Original toggles between the current passage and the last variant. The event reports a one-based variant number or zero for Original and plain notes. The component displays supplied text without rewriting the document. Recreate ranges if the host replaces or moves their text nodes.

## Placement and checks

The first visible fragment anchors the connector. Neighbouring tags share the vertical space, including two annotations on the same line. When the tags exceed the available height, their column scrolls independently. Narrow margins use numbered buttons with full accessible names. Browsers with CSS Custom Highlights also underline the passage.

Tab to a tag and press Enter. Check the panel stays inside the reader while scrolling and zooming. Try longer variants and an interrupted close. Escape returns focus to the tag and outside clicks keep their new target. The panel fades over `--ss-feedback` and the quotation resizes over `--ss-slide`. Reduced motion applies both changes immediately. Repeat with forced colours and at 320 px. The [browser checks](../tests/annotations.js) cover collisions, focus, interruption, variant comparison, reflow, constrained actions and removal.
