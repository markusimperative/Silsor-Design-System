# Document outline

Open **Pages → Navigation** in the [Field journal](../workspace.html). Expand a heading with its chevron. Choose a title to visit the passage or use **Notes** and **Reviews** to browse the two kinds of annotation. Scrolling the document updates the current location and leaves the page selection alone.

## Mount

Load [foundations.css](../ui/foundations.css), [outline.css](../ui/outline.css) and [outline.js](../ui/outline.js). Give the outline an empty container. A fixed height or a place in a height-constrained flex column lets the list scroll under its filters.

```html
<div class="ss-outline" id="outline" style="width: 182px; height: 360px"></div>
<output id="destination"></output>
<script>
  const root = document.getElementById('outline')
  const outline = Silsor.outline(root)
  outline.set([
    {
      id: 'shore', label: 'The shore', page: 1, kind: 'heading',
      children: [
        {id: 'tide', label: 'Tide marks', page: 1, kind: 'heading', children: [
          {id: 'depth', label: 'Depth at noon', page: 1, kind: 'note'},
          {id: 'units', label: 'Confirm units', page: 1, kind: 'review'}
        ]}
      ]
    },
    {id: 'bridge', label: 'The bridge', page: 2, kind: 'heading'}
  ])
  root.addEventListener('ss-navigate', event => {
    document.getElementById('destination').value = event.detail.id
    outline.follow(event.detail.id)
  })
  outline.follow('shore')
</script>
```

The example displays the chosen id. In an application, map the id to a heading, range or annotation and pass the actual reading position back to `follow`. The [reader](reader.md) and host own document scrolling. Report ordinary scrolling, interrupted jumps and search results through the same path.

## Contract

| Call or event | Behaviour |
| --- | --- |
| `Silsor.outline(root)` | Returns the existing controller if the root is already mounted. |
| `set(entries)` | Replaces the hierarchy in document order. Retains the active id, filter, focus and disclosure choices where possible. Pass an empty array to clear the entries. |
| `follow(id)` | Updates the current location silently. A missing id clears it. Repeating the current id leaves the outline scroll position alone. |
| `ss-navigate` | Activating an entry emits one bubbling event with `detail.id`. The host decides whether to move. Disclosure and filtering never request a jump. |
| `destroy()` | Disconnects observers and listeners and empties the root. |

Each entry needs a unique nonempty string `id`, plain text `label`, numeric `page` and `kind` of `heading`, `note` or `review`. Supply nested entries in `children`. When a page moves, update the order and page numbers with `set` and retain the original ids. A child shares its parent's visible page number when they match. Every entry's accessible name includes its kind and page.

**All** opens branches on the current page and the path to the current entry. Manual changes persist separately for each filter. A filtered view keeps matching entries under the nearest matching ancestor and opens them by default. If the current entry is hidden, the nearest visible ancestor carries `aria-current="location"`. When the filter hides the entire path, the marker returns once a matching ancestor or the entry becomes visible.

## Keyboard and motion

- Tab reaches the selected filter, disclosure buttons and entry titles. Arrow keys change the native radio filter. Enter or Space activates a button.
- Up and Down move between visible entries. Home and End reach the first and last. Right opens a branch or enters its first child. Left closes a branch or moves to its parent. Horizontal directions reverse in right-to-left layouts.
- Following a location keeps keyboard focus in place. A branch containing focus stays open until focus leaves. Removing a focused entry favours the next surviving neighbour at equal distance. An empty list returns focus to the selected filter.
- A closing branch becomes inert immediately. Its height, opacity and chevron reverse from their current positions. [Reduced motion](motion.md) applies the final state straight away.

Try the [browser checks](../tests/index.html) with the panel hidden and visible. Filter to Notes, return to All and reverse a disclosure mid-motion. Check that the reader moves only when you activate a destination.
