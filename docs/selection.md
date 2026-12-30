# Selection and reorder

Use a vertical collection for page thumbnails, sections or layers. The list owns the selected keys and its scroll position. The host owns the data and decides when to save the new order.

Load [foundations.css](../ui/foundations.css), [collection.css](../ui/collection.css), [selection.css](../ui/selection.css), [collection.js](../ui/collection.js) and [selection.js](../ui/selection.js). Include [input.js](../ui/input.js) to keep the effective input layout stable during multiple selection.

## Markup

Give every row a unique string key. Use a button for the main action and a separate, named grip for moving. The grip limits drag capture to a small area, leaving the rest of the row free for touch scrolling. Cap the height of the list itself to enable automatic scrolling near its edges.

```html
<div class="ss-collection" id="sections" role="group" aria-label="Sections"
     style="max-height: 240px; overflow: auto">
  <div data-key="sea">
    <button type="button" data-ss-item aria-pressed="true">Sea</button>
    <button type="button" data-ss-grip aria-label="Move Sea">⠿</button>
  </div>
  <div data-key="hill">
    <button type="button" data-ss-item>Hill</button>
    <button type="button" data-ss-grip aria-label="Move Hill">⠿</button>
  </div>
</div>
<button type="button" id="pick" aria-pressed="false">Select multiple</button>
<button type="button" id="up">Move up</button>
<button type="button" id="down">Move down</button>
<output id="result"></output>
```

Initialize after the scripts and markup are ready.

```js
const list = document.getElementById('sections')
const choice = Silsor.selection(list)
const pick = document.getElementById('pick')
const result = document.getElementById('result')
pick.onclick = () => { choice.picking = !choice.picking }
document.getElementById('up').onclick = () => choice.move(-1)
document.getElementById('down').onclick = () => choice.move(1)
list.addEventListener('ss-selection', ({detail}) => {
  pick.setAttribute('aria-pressed', String(detail.picking))
  result.value = detail.keys.length + ' selected'
})
list.addEventListener('ss-reorder', ({detail}) => {
  result.value = 'Order changed. ' + detail.order.join(', ')
})
```

## Interaction

- Click a row to select it. Ctrl or Command toggles that row. Shift extends a range from the anchor. When choices are available at least one stays selected.
- Use Up, Down, Home or End to navigate. Shift extends a range. Ctrl or Command with an arrow moves focus without changing selection. Alt with Up or Down moves the selected block. Keep move buttons available for touch and keyboard use.
- Set `choice.picking = true` to toggle rows with single taps. Set it to false to keep the selection. Escape inside the list restores the selection from before picking. Already committed reorders remain in place.
- Drag a grip to preview an insertion. The selected rows move together in reading order. Dragging an unselected row moves only that row. Release near the list to commit once. Escape, a cancelled pointer, loss of capture or dropping away from the list cancels the gesture and restores scrolling. A tap on an unselected grip selects the row for the move controls.

## Integration

| Member | Contract |
| --- | --- |
| `choice.keys`, `choice.key` | Selected keys in current list order and the current key. Initially set by `aria-pressed` or the first available item. |
| `choice.select(key)` | Select a new key without changing focus or scrolling. An already selected key keeps the group intact. |
| `choice.move(-1)`, `choice.move(1)` | Move the selection over the row above or below the group. Return false at the boundary. |
| `choice.refresh()` | Cancel a preview and reconcile selection after the host inserts, filters or removes rows. |
| `choice.destroy()` | Release gesture handlers and any layout hold before discarding the list. |

Both events bubble from the list. `ss-selection` reports `{keys, key, picking}`. `ss-reorder` reports `{order, keys}` after a changed order. Save using that event. A preview never changes document data. Reuse the same row elements to preserve focus and [collection motion](collection.md).

## Filtering

Set `hidden` on keyed rows and call `refresh()` after the collection update. Moves and drag previews use only visible, enabled rows. Hidden and disabled rows keep their original slots in the complete order reported by `ss-reorder`.

```js
Silsor.reflow(list, () => {
  for (const row of list.querySelectorAll(':scope > [data-key]')) {
    row.hidden = !row.textContent.toLowerCase().includes(query.toLowerCase())
  }
})
choice.refresh()
```

With no matches, `choice.keys` is empty, `choice.key` is undefined and moves do nothing. When matches return, selection resumes on previously selected keys that are available again, falling back to the first available item.

For custom styling, the list exposes `data-ss-picking` and `data-ss-preview`. Rows expose `data-ss-selected`, `data-ss-current` and `data-ss-moving`. Keep the row layout vertical and let the list provide the positioning context.

## Check

Select two separated items. Move them once and verify relative order, selection and focus. Drag towards a scrolling edge and press Escape. Check that the insertion marker disappears and the original order and scroll position return. Repeat with a touch pointer, forced colours and reduced motion.
