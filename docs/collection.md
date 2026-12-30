# Collection movement

Use this when the same items change order, when filtering removes an item, or when a copy needs a visible connection to its source. For a static list or the first render, ordinary markup is enough.

Load `ui/collection.css` and `ui/collection.js`. Put `ss-collection` on a grid or a column of items. Give each direct child a unique, stable string key. The host chooses the item size, spacing and visual order.

```html
<div class="ss-collection" id="notes">
  <button type="button" data-key="sea">Sea</button>
  <button type="button" data-key="sky">Sky</button>
</div>
<button type="button" id="duplicate">Duplicate Sea</button>
```

```js
const notes = document.querySelector('#notes')
let serial = 0
document.querySelector('#duplicate').onclick = () => {
  const source = notes.querySelector('[data-key="sea"]')
  const copy = document.createElement('button')
  copy.type = 'button'
  copy.dataset.key = 'copy-' + ++serial
  copy.textContent = 'Sea copy ' + serial
  Silsor.reflow(notes, () => source.after(copy), {
    from: source.dataset.key, copy: copy.dataset.key
  })
}
```

## Contract

- Call `Silsor.reflow(container, mutate, options)` once per change. Update the DOM synchronously inside `mutate`. Complete any data loading first. For sorting, moving or removing, omit `options`.
- Keep existing nodes and their keys when moving items. For a duplicate, `from` identifies the original and `copy` identifies a new key. The caller creates the new data and decides its final position.
- Use a plain wrapper for each animated item. Put hover transforms on the contents. Use `hidden` or remove items when filtering. Select current items with `:scope > [data-key]` to skip temporary visual elements.
- The component animates visible positions. The host owns the outer layout and scroll position. Reserve space around the collection if neighboring controls must stay still.

## What to verify

1. Remove an item. Its inert copy shrinks away before surviving items close the gap. A removed focused item transfers focus to an available control in the next item or the previous one at the end. When emptying the whole list, the host should focus a suitable control.
2. Duplicate an item. A shared surface briefly pinches as the new item moves out from its source.
3. Reverse an order change midway. The next movement starts at the current painted positions. Focus stays on the moved control.
4. Repeat with reduced motion enabled in the operating system or `data-motion="reduced"` on the document element. The final order and focus are available immediately.
