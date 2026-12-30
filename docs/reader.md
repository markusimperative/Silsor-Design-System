# Reading, zoom and Find

Use [reader.css](../ui/reader.css) and [reader.js](../ui/reader.js) with [foundations.css](../ui/foundations.css). The host supplies page content and the surrounding toolbar. Every reader owns its scroll position, highlights and zoom.

## Start with a fixed viewport

```html
<label>Find <input type="search" id="query"></label>
<button type="button" id="previous">Previous</button>
<button type="button" id="next">Next</button>
<output id="count" aria-live="polite"></output>
<button type="button" id="fit">Fit width</button>
<div class="ss-reader" role="region" aria-label="Field journal" tabindex="0"
     style="height: 320px; --ss-page-width: 410px">
  <div data-ss-content>
    <article data-key="sea" style="min-height: 380px">The tide is low.</article>
    <article data-key="bay" style="min-height: 380px">The tide is turning.</article>
  </div>
</div>
```

```js
const viewport = document.querySelector('.ss-reader')
const query = document.getElementById('query')
const count = document.getElementById('count')
const reader = Silsor.reader(viewport)
viewport.addEventListener('ss-results', ({detail}) => {
  count.value = detail.count ? detail.index + ' of ' + detail.count : query.value ? 'No matches' : ''
})
query.oninput = () => reader.find(query.value)
query.onkeydown = event => {
  if (event.isComposing) return
  if (event.key === 'Enter') reader.step(event.shiftKey ? -1 : 1)
  if (event.key === 'Escape' && query.value) {
    event.preventDefault()
    query.value = ''
    reader.clear()
  }
}
document.getElementById('previous').onclick = () => reader.step(-1)
document.getElementById('next').onclick = () => reader.step(1)
document.getElementById('fit').onclick = () => reader.fit()
```

Mount once the markup and script have loaded. Give the viewport a constrained height and no padding. Put keyboard-accessible controls outside it. Use a single child with `data-ss-content`, stable unique string keys on its direct pages, and host styles for the paper. At defaults pages are 410 px wide, separated by 16 px. Control those measurements with `--ss-page-width`, `--ss-page-gap` and `--ss-reader-gutter`.

The reader adds a temporary wrapper to measure the scrollable extent without rewrapping text. Look up pages inside `[data-ss-content]` after mounting. Apply custom transforms to inner elements so the reader can scale the stack.

## Interaction contract

| API | Observable result |
| --- | --- |
| `reader.current`, `reader.scale` | Read the current page key and displayed zoom factor. A reading line one third down the viewport follows native scrolling. At the end it follows the last page. |
| `reader.targetScale` | Use the requested zoom factor for repeated steps. For example, `reader.zoom(reader.targetScale + .1)` adds ten percentage points even during an earlier step. |
| `reader.go(key)` | Align the requested page near the top, clamped to available space. The native selection and keyboard focus stay in place. |
| `reader.reveal(range)` | Move a native range to the reading line without starting a search. Use this when visiting an annotation from the outline. Returns false if the range is outside the stack or has no visible text geometry. |
| `reader.zoom(factor)` | Pass 1 for 100%. The factor is limited to 0.1–4. A preset or slider keeps the centre anchored. Ctrl + wheel follows the pointer where scroll bounds allow. |
| `reader.fit()` | Fit the page width inside the gutters. Fit follows width changes until the next manual zoom. |
| `reader.snapshot()`, `reader.restore(snapshot)` | Save and revisit the reading point, zoom and fit mode. Use the same keys to follow a reordered page. Pass true as a second argument to restore immediately. |
| `reader.refresh()` | After replacing, hiding or reordering pages, synchronously remeasure and update active search results. The viewport and stack are also observed for size changes. |
| `reader.find(text)` | Search literal, case-insensitive phrases across inline formatting within a paragraph. The first nonempty query remembers the original reading point. Surrounding whitespace is trimmed. |
| `reader.step(1)`, `reader.step(-1)` | Visit adjacent matches, wrapping at either end. Focus remains on the host control. |
| `reader.clear()` or `reader.find('')` | Remove highlights and return to the position and zoom saved before search. |
| `reader.destroy()` | Cancel travel and observers, remove this reader's highlights and restore the original stack structure. |

The viewport emits two bubbling events. `ss-reading` reports `{key, scale}` during movement. Read the initial state directly after mounting. `ss-results` reports `{index, count}` with one-based positions and zero for no match. Reflect reading events in the controls without calling `go` or `zoom` again from those listeners.

Search uses the browser's CSS Custom Highlight API to paint ranges without rewriting markup. Browsers without this API still visit results and provide counts. Exclude decorative content with `data-ss-ignore`. Search handles text in the loaded pages. Replacement, editing history and persistence belong to the host.

## Check

Scroll across a page boundary. Interrupt a long jump with the wheel or touch. Change the zoom several times, then choose Fit and resize the viewport. Find a phrase spanning italic text, visit the last match and clear the query. Verify the starting position, zoom, focus and markup survive. Repeat under reduced motion to check immediate destinations.
