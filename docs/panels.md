# Panels and popovers

Use a side panel when the reader needs the contents alongside their work. Use a popover for a short task near its trigger. Load the shared theme, `ui/panels.css` and `ui/panels.js`.

## Side panel

Reserve a slot in the parent layout to keep the canvas still. The panel is 200 px wide, shrinks to fit narrower slots and takes its height from the content. Use `data-side="right"` for the mirrored entrance.

```html
<button type="button" data-ss-toggle aria-controls="outline" aria-expanded="true">
  Outline
</button>
<div style="width: 200px; max-width: 100%">
  <aside class="ss-panel" id="outline" data-side="left" aria-label="Outline">
    <button type="button" data-ss-close>Close outline</button>
  </aside>
</div>
```

Both panels enter from their outer edge. By default they travel 9 px over 220 ms with ease-out. On close they retreat 10 px over 160 ms with ease-in, fading out over 150 ms. To customize those durations set `--ss-panel-in`, `--ss-panel-out` and `--ss-panel-fade-out`.

## Adaptive height

Add `data-ss-adaptive` to a side panel. Put all controls inside one plain wrapper with no external margin. Keep the wrapper mounted when changing tabs or updating content. The panel observes its size, keeping the top edge fixed while the bottom moves. The transition takes 220–320 ms depending on travel. Reversing a disclosure continues from the current height.

```html
<button type="button" data-ss-toggle aria-controls="image-tools" aria-expanded="true">
  Edit image
</button>
<aside class="ss-panel" id="image-tools" data-side="right" aria-label="Edit image"
       data-ss-adaptive style="--ss-panel-max: min(320px, 70dvh)">
  <div>
    <strong>Image</strong>
    <details>
      <summary>Appearance</summary>
      <label>Opacity <input class="ss-range" type="range" min="0" max="100" value="85"></label>
    </details>
  </div>
</aside>
```

By default the maximum height is the viewport height minus 32 px. Set `--ss-panel-max` according to the space available below your toolbar. The panel scrolls when the content exceeds the limit. The wrapper must be free to grow with its contents.

## Anchored popover

Place the popover immediately after its button in reading order. Give it an accessible name and a unique ID. The default width is 240px. Set `--ss-popover-width` on the popover to change it.

```html
<button type="button" data-ss-toggle aria-controls="options" aria-expanded="false">
  Options
</button>
<div class="ss-popover" id="options" role="dialog" aria-label="Options" hidden>
  <label><input type="checkbox"> Show captions</label>
  <button type="button" data-ss-close>Done</button>
</div>
```

## Behavior

- Each surface has one trigger. Its initial `aria-expanded` value determines visibility. Include `hidden` on closed surfaces to avoid a flash before startup.
- Side panels leave focus on their trigger. A popover receives focus on open and follows its trigger during scrolling. It opens above the trigger if there is more room there and it cannot fit below.
- Escape within the surface and a close button return focus to the trigger. Clicking or tabbing outside dismisses a popover and leaves the new target available.
- Escape acts on one level at a time. Cancel a drag first, then dismiss the popover, then close the enclosing panel. Nested controls that handle Escape must call `preventDefault()` before the event reaches their enclosing surface.
- Closing makes the contents inert immediately. Reopening during the exit reverses the movement. Both system and page-level reduced motion settings skip the transition.
- Initialization runs automatically. After inserting a new trigger and surface, call `Silsor.mountPanels(container)` with the element that contains the trigger. Repeating this call is safe.

## Check a change

Open, close and reopen quickly. Verify a single click toggles once, focus can reach every control, Escape restores the trigger and the workspace stays aligned. Expand a disclosure and reverse it midway. Check that long content scrolls within the cap. Repeat near the bottom of a narrow viewport and with reduced motion enabled.
