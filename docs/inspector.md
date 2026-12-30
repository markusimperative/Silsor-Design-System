# Contextual inspector

Choose this pattern when the tools in a panel depend on a selection. The host chooses the view and supplies a stable object key. A selection change leaves the page, its scroll position and any focused field outside the inspector alone.

Load [foundations](../ui/foundations.css), [panels](panels.md), [surfaces](surfaces.md), [inspector.css](../ui/inspector.css) and [inspector.js](../ui/inspector.js) in that order. Use the existing [panel trigger](panels.md) for a collapsible side panel.

```html
<aside class="ss-panel" data-ss-open data-ss-adaptive aria-label="Edit">
  <div class="ss-inspector" id="tools">
    <section data-ss-view="text">
      <label>Title <input data-ss-field="title"></label>
    </section>
    <section data-ss-view="image" hidden>
      <label>Caption <input data-ss-field="title"></label>
      <details data-ss-disclosure="image-size"><summary>Size</summary>Fit width</details>
    </section>
  </div>
</aside>
```

```js
const tools = Silsor.inspector(document.getElementById('tools'))
tools.show('image', 'photo-2')
```

Keep each view mounted with a unique name. Use the inspector as the sole inner wrapper of an adaptive panel. The existing stack animation moves between views. Reusing the same type with a different key updates the selection without replaying the entrance. Bind values to the new object in the host.

- `show(name, key)` returns true for a change. Read `current` and `key`. The bubbling `ss-inspect` event carries `name`, `key`, `previous` and `previousKey`.
- Use matching `data-ss-field` values to transfer keyboard focus between equivalent controls. The fallback is the first visible field or the incoming section.
- Native disclosures retain their open state. Give each a unique `data-ss-disclosure` value to include its boolean in `snapshot()`. The host may keep the snapshot and call `restore(snapshot)` on a new mount. The snapshot excludes object keys, contents and input values.
- Use `destroy()` to release the inspector and its stack. Avoid binding a second menu controller to the same element.

Try the [Field journal](../workspace.html). Switch from a paragraph to an illustration and back, including midway through the slide. Check the panel width, open sections, focus and reduced motion.
