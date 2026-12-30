# Menus and modal previews

Load [foundations.css](../ui/foundations.css), [surfaces.css](../ui/surfaces.css) and [surfaces.js](../ui/surfaces.js). Initialize the controls after the markup and scripts have loaded. Both controllers can be looked up again by calling the same function with the same element. Use `destroy()` before removing a mounted root.

## Nested menu

Put the stack inside an [anchored popover](panels.md#anchored-popover), a side panel or a stable area of the page. Put borders, padding and shadows on the outer surface. Keep one direct child per named view. Use a button with `data-ss-next` to push a view and `data-ss-back` to return.

```html
<div class="ss-stack" id="settings">
  <section data-ss-view="home">
    <button type="button" data-ss-next="tools">Tools</button>
  </section>
  <section data-ss-view="tools" hidden>
    <button type="button" data-ss-back>Back</button>
    <label><input type="checkbox"> Show guides</label>
  </section>
</div>
```

```js
const settings = Silsor.stack(document.getElementById('settings'))
```

The first visible section is home. Other sections remain mounted so unfinished input survives a round trip. The departing section becomes inert immediately. The next view slides into place and the stack takes its height over 260 ms. Reversing uses the current positions and opacity. Focus moves to the new view and returns to the button that opened it.

- `settings.current` gives the active name. The bubbling `ss-view` event carries `detail.name` and `detail.previous`.
- `settings.go('tools')` visits a view. `settings.back()` returns one level and reports whether a step was available.
- `settings.go('tools', {focus: false})` changes a flat pane from an external control. The caller retains focus and owns selected state. Use `history: true` to record a back step even if leaving focus outside.
- `settings.reset()` restores the home view immediately and clears history. Use it when dismissing a menu that should always reopen at home. The host decides whether to discard edits.
- Escape acts on the active interaction first. Cancel a drag, go back one level, then dismiss the parent. Nested keyboard handlers should call `preventDefault()` when they consume the key.

## Shared preview

Use a native dialog for a task that temporarily isolates the rest of the interface. Give it a unique accessible name and a clear way to leave. Place the dialog outside any menu or panel. Give the preview a stable aspect ratio and size before opening it.

```html
<button id="preview" type="button" aria-haspopup="dialog">
  <img src="catalogue/coast.svg" width="100" alt="Preview the coast">
</button>
<dialog class="ss-modal" aria-label="The coast" id="large">
  <button type="button" data-ss-close autofocus>Done</button>
  <img data-ss-destination src="catalogue/coast.svg" alt="A lighthouse"
       style="display:block;width:100%;aspect-ratio:15/11">
</dialog>
```

```js
const button = document.getElementById('preview')
const preview = Silsor.modal(document.getElementById('large'))
button.onclick = () => preview.open(button, button.querySelector('img'))
```

- `open(trigger, source)` expands the real dialog from the source over 380 ms. The source keeps its layout space. Mark the matching content with `data-ss-destination` and keep other controls as separate direct children. Use the same proportions for both images. Reserve the dialog transform for this movement.
- Omit the source for a short 210 ms entrance. This fallback also applies when the source has left the viewport or a matching element has no size.
- `close()`, a button with `data-ss-close`, Escape and an outside press followed by an outside click return to the trigger. Keep the trigger and source mounted until the native `close` event. Use the controller for animated dismissal.
- `opened` and the bubbling `ss-modal-change` event's `detail.open` indicate the requested state. The dialog remains modal through the exit. Calling `open()` during exit reverses the live motion.
- Use `data-motion="reduced"` on the document element or the system setting for immediate state changes.

## Check a change

Open a submenu, make a selection and use Escape twice. Confirm focus returns through both triggers. Open and dismiss a preview halfway through its entrance, then open it again. The original should keep its position and reappear exactly once. Check Tab, a narrow viewport and reduced motion. The [browser checks](../tests/index.html) exercise the menu and dialog together.
