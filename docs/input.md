# Input and focus

Include [foundations.css](../ui/foundations.css), [controls.css](../ui/controls.css) and the optional [input.js](../ui/input.js) once per page. The other components still work without the script. It has no storage or network access.

## Try it

In the [catalogue](../index.html#input), use **Appearance → Interaction** to select a preference. Press Tab, tap the preview or move a mouse. The example reports the last input, the effective layout and the keyboard focus cue. Preferences last for this page visit. A host can save explicit preferences and restore them on startup.

| Mode | How actions appear |
| --- | --- |
| `auto` | Start with the device's primary pointer. Touch reveals actions. Keyboard, mouse and pen select the compact layout. |
| `desktop` | Show on hover or focus, independent of the last device. |
| `touch` | Keep visible, including when a hardware keyboard takes focus. |

```html
<div>
  Inland trail
  <button type="button" class="ss-button ss-reveal">Pin</button>
</div>
<script defer src="ui/input.js"></script>
```

A direct child with `ss-reveal` keeps its space and stays in the tab order. Its parent reveals it on hover or focus. An open or pressed button stays visible. To hold actions open from the parent, set `data-ss-show`. Use a visible label or a labelled icon. Leave essential actions visible if their location would otherwise be hard to discover.

## Host API

```js
// Call this after the deferred script loads.
Silsor.input.configure({mode: 'auto', focus: 'ring'})
const {method, layout, mode, focus} = Silsor.input.state
document.addEventListener('ss-input-change', event => {
  console.log(event.detail.layout)
})
```

Set `data-ss-mode` and `data-ss-focus` on the document element for initial preferences. Pass later changes to `configure`. Invalid options throw a TypeError. The event reports a snapshot after a change. Read `state` once for initial rendering.

- `method` is mouse, touch, pen or keyboard. A real press takes priority. A mouse must travel at least 24 px within 350 ms to reclaim the layout after touch or pen. A normal wheel movement also counts. Pinch zoom and modifier-only key presses do not count.
- `layout` is desktop or touch. Its CSS attribute is `data-ss-layout`. Changes wait for pointer release, cancellation or the end of a native drag.
- `focus` is ring or subtle. Keyboard focus keeps a visible outline by default. Subtle uses an inset underline. Forced colours retain the browser focus path. Text entry retains its own focus cue. Use `ss-action` on a custom action with its own native focus style to opt into the same behaviour.

For a longer interaction such as selecting several items, keep the controls in place with a hold. Release it on every exit path, including cancellation. Calls can overlap.

```js
const release = Silsor.input.hold()
try {
  await chooseItems()
} finally {
  release()
}
```

The document's `data-ss-input` reflects live focus intent so a keyboard cue can appear immediately. The published layout and snapshot wait for the last hold to finish. A focus cue does not depend on which layout is active.

## Check

Tap a row and make a tiny trackpad movement. The controls should stay visible. Now move the pointer deliberately and press Tab. The current action should remain reachable. Repeat with the Touch override and both focus styles. Check holding, cancelling and releasing an active selection.
