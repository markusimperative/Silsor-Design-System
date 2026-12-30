# Text selection and caret

Load [foundations.css](../ui/foundations.css), [text-anchor.css](../ui/text-anchor.css) and [text-anchor.js](../ui/text-anchor.js). Mount after the [reader](reader.md). The scroll viewport needs `position: relative` so it can hold the indicator outside the scaled page stack.

```js
const viewport = document.querySelector('.ss-reader')
const root = viewport.querySelector('[data-ss-content]')
const anchor = Silsor.textAnchor(root, {viewport})
root.addEventListener('ss-text-anchor', ({detail}) => {
  const {range, rects, caret} = detail
  // Use rects to place a note beside the selected text.
})
```

Text stays selectable in reading mode. Set `contenteditable="plaintext-only"` on individual paragraphs or headings to enable native editing. The host owns focus, editing permissions and saved changes.

## Geometry

- `anchor.range` returns the live browser range when a single selection lies entirely within the root. Treat it as read-only. To move an endpoint independently, use `range.cloneRange()`.
- The bubbling `ss-text-anchor` event reports the range and its geometry on selection, input, scroll, resize and reader zoom. Leaving the root clears the range and caret and sends an empty array of rectangles.
- `Silsor.rangeRects(range)` also works independently. It returns an array of `DOMRect` objects in browser client pixels, including offscreen fragments. A wrapped or formatted passage can yield several rectangles per line. Coordinates already include the reader scale.
- For a collapsed range, `caret` is the single measurable insertion point. When a soft wrap has two possible positions, `rects` contains both and `caret` is null. Explicit breaks and preserved newlines supply blank line bounds. An empty horizontal block uses its alignment, font and line height.
- Call `anchor.refresh()` after host layout changes. Call `anchor.destroy()` before removing the viewport. Both preserve the native selection.

## Check

Select backwards across two paragraphs. Zoom and scroll, then copy the text. In an editable heading, press End and insert two line breaks. Move up and extend with Shift + Arrow. The steady indicator follows the text height. Set `--ss-caret` on the viewport to suit the paper colour.

The browser draws the caret during input composition, touch or pen use, forced colours and ambiguous line wraps. Verify composition with an input method installed on the device. Keyboard editing, undo and touch handles stay under browser control.
