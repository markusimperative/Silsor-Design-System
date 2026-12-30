# Workspace frame

Use the frame when users need to change tools without losing their place. In the [Field journal](../workspace.html), switch tools while watching the ribbon edges, the side panel buttons and the page. Only the commands in the middle move.

## Set up

Load [foundations.css](../ui/foundations.css), the styles and scripts for [segmented controls](segmented.md) and [panels](panels.md), then [frame.css](../ui/frame.css) and [frame.js](../ui/frame.js). Give the parent a definite height. Set scrolling on the stage or its reader so the ribbon and footer stay in place.

```html
<main class="ss-frame" aria-label="Notebook">
  <header class="ss-appbar">
    <button type="button" data-ss-compact-toggle>Compact ribbon</button>
  </header>
  <div class="ss-ribbon">
    <div class="ss-segmented" data-ss-tools role="group" aria-label="Tools">
      <button type="button" aria-controls="text" aria-pressed="true">Text</button>
      <button type="button" aria-controls="layout" aria-pressed="false">Layout</button>
    </div>
    <div class="ss-toolstage">
      <div class="ss-toolset" id="text"><button type="button">Bold</button></div>
      <div class="ss-toolset" id="layout" hidden><button type="button">Margins</button></div>
    </div>
    <div class="ss-persistent">
      <button type="button" data-ss-toggle aria-controls="pages" aria-expanded="true">Pages</button>
      <button type="button" data-ss-toggle aria-controls="edit" aria-expanded="false">Edit</button>
    </div>
  </div>
  <div class="ss-frame-body">
    <aside class="ss-panel" id="pages" aria-label="Pages">Page 1</aside>
    <article class="ss-stage" tabindex="0" style="overflow:auto">Notebook content</article>
    <aside class="ss-panel" id="edit" data-side="right" aria-label="Edit" hidden>Properties</aside>
  </div>
  <footer class="ss-status">
    <div class="ss-island">Page 1 of 1</div>
    <div class="ss-island">100%</div>
  </footer>
</main>
```

```js
const root = document.querySelector('.ss-frame')
const workspace = Silsor.frame(root)
```

Mount after the markup is in the document. Each tool choice points to a unique group inside its frame. Keep the choices and panel buttons outside the changing groups. Connect commands such as Bold and Margins to your own application.

## Interaction

- Arrow keys move between tool choices. The departing group becomes inert immediately. If focus was inside that group, it moves to the new choice. Quick reversals continue from the current position. Reduced motion skips the transition.
- Ctrl+F1 inside the frame or the compact button switches between 76 and 52 px. The chosen group stays active. Add `data-ss-compact` to the root to start compact.
- Above 920 px both panels can open independently. The stage keeps its space when either closes. At 920 px or less the frame dismisses both and allows one overlay at a time. Escape or pressing the stage dismisses it. At 740 px or less the tools move to a second row, adding 42 px to either ribbon height. These thresholds follow the frame width, including inside an embedded example.

## Controller

Calling `Silsor.frame(root)` again returns the same controller. Read `workspace.index` and `workspace.overlay`, select a zero-based group with `workspace.select(1)`, read or assign `workspace.compact`, and close the panels with `workspace.dismiss()`. The root emits bubbling `ss-tools` with `detail.index` and `detail.id`, and `ss-compact` with `detail.compact`.

When removing a dynamic workspace, disconnect the frame observer and listeners, then release the separately mounted selector.

```js
workspace.destroy()
Silsor.segmented(root.querySelector('[data-ss-tools]')).destroy()
root.remove()
```

[Run the browser checks](../tests/index.html) for interrupted changes, stable geometry, shortcut handling and narrow overlays.
