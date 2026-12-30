# Panels and popovers

Use a side panel when the reader needs the contents alongside their work. Use a popover for a short task near its trigger. Load the shared theme, `ui/panels.css` and `ui/panels.js`.

## Side panel

Reserve a slot in the parent layout to keep the canvas still. The panel is 200px wide, shrinks to fit narrower slots and takes its height from the content. Use `data-side="right"` for the mirrored entrance.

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
- Closing makes the contents inert immediately. Reopening during the exit reverses the movement. Both system and page-level reduced motion settings skip the transition.
- Initialization runs automatically. After inserting a new trigger and surface, call `Silsor.mountPanels(container)` with the element that contains the trigger. Repeating this call is safe.

## Check a change

Open, close and reopen quickly. Verify a single click toggles once, focus can reach every control, Escape restores the trigger and the workspace stays aligned. Repeat near the bottom of a narrow viewport and with reduced motion enabled.
