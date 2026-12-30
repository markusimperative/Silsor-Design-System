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

## Duplicate a cover

For a card with text and actions, mark one direct child with `data-ss-cover`. Use a block or image with a stable size. Allow the cover to travel outside its wrapper. Give the copy the same structure and a new key.

```html
<div class="ss-collection" id="books">
  <article data-key="sea">
    <img data-ss-cover src="catalogue/coast.svg" width="140" alt="">
    <strong>Coastal light</strong>
    <button type="button" id="copy-book">Duplicate</button>
  </article>
</div>
<template id="book-copy">
  <article>
    <img data-ss-cover src="catalogue/coast.svg" width="140" alt="">
    <strong></strong>
  </article>
</template>
```

```js
const books = document.getElementById('books')
const template = document.getElementById('book-copy')
let copies = 0
document.getElementById('copy-book').onclick = () => {
  const source = books.querySelector('[data-key="sea"]')
  const copy = template.content.firstElementChild.cloneNode(true)
  copy.dataset.key = 'coast-' + ++copies
  copy.querySelector('strong').textContent = 'Coastal light copy ' + copies
  Silsor.reflow(books, () => source.after(copy), {
    from: source.dataset.key, copy: copy.dataset.key
  })
}
```

In the [working example](../index.html#collections), two covers share the source highlight for 420 ms. A shallow indentation marks their separation. The source returns to its original size over 245 ms while the copy travels for 390 ms. Alternate grid rows follow 54 ms later. The source label stays with its card and the new label appears at the destination. A single column or a container with `data-list` uses a vertical split. With no marked cover, the entire item separates.

## Contract

- Call `Silsor.reflow(container, mutate, options)` once per change. Update the DOM synchronously inside `mutate`. Complete any data loading first. For sorting, moving or removing, omit `options`.
- Keep existing nodes and their keys when moving items. For a duplicate, `from` identifies the original and `copy` identifies a new key. The caller creates the new data and decides its final position.
- Use a plain wrapper for each animated item. Put hover transforms on the contents. Use `hidden` or remove items when filtering. Select current items with `:scope > [data-key]` to skip temporary visual elements.
- The component animates visible positions. The host owns the outer layout and scroll position. Reserve space around the collection if neighboring controls must stay still.
- Focus follows an available control in the same item, then the nearest visible neighbour in the previous reading order. An equal distance favours the next item. Disabled, hidden and inert controls are skipped. The host can explicitly focus another control during the update. Provide a fallback such as a filter or Reset when no items remain.

## What to verify

1. Focus one of three items. Filter it out using `hidden` and repeat by removing it. Verify the same keyboard destination in both cases. Disable the last item and repeat from the middle.
2. Duplicate the last item in a grid row. Verify the two covers pause over the original card, the opening moves across the row boundary, and the copy reaches its destination. Repeat in a list.
3. Reverse an order change midway. The next movement starts at the current painted positions. Focus stays on the moved control. Tab into a moving item to settle the motion and see its controls immediately.
4. Repeat with reduced motion enabled in the operating system or `data-motion="reduced"` on the document element. The final order and focus are available immediately.
