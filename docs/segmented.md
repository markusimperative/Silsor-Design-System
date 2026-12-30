# Segmented control

Use this control for a short set of mutually exclusive choices. Use a button group to change a setting and tabs to switch the visible panel.

Load the shared theme tokens, [segmented.css](../ui/segmented.css) and [segmented.js](../ui/segmented.js). The script works as a classic deferred script. No package or build step is required.

## Choose a value

```html
<div class="ss-segmented" role="group" aria-label="Margins" id="margins">
  <button type="button" aria-pressed="false">Narrow</button>
  <button type="button" aria-pressed="true">Normal</button>
  <button type="button" aria-pressed="false">Wide</button>
</div>
```

The example below lets the page guide follow the thumb continuously. Save the choice only on `ss-change`. Both events bubble from the group and use zero-based positions.

```js
const margins = document.querySelector('#margins')
margins.addEventListener('ss-preview', ({detail}) => {
  // 0 is Narrow, 0.5 is halfway to Normal, 2 is Wide.
  document.documentElement.style.setProperty('--example-inset', (5 + 5 * detail.position) + '%')
})
margins.addEventListener('ss-change', ({detail}) => {
  const chosen = margins.children[detail.index]
  console.log('Selected', chosen.textContent)
})
```

## Switch panels

```html
<div class="ss-segmented" role="tablist" aria-label="Document navigation">
  <button type="button" role="tab" id="pages-tab" aria-controls="pages"
          aria-selected="true">Pages</button>
  <button type="button" role="tab" id="outline-tab" aria-controls="outline"
          aria-selected="false" tabindex="-1">Navigation</button>
</div>
<section role="tabpanel" id="pages" aria-labelledby="pages-tab" tabindex="0">
  Page thumbnails
</section>
<section role="tabpanel" id="outline" aria-labelledby="outline-tab" tabindex="0" hidden>
  Document outline
</section>
```

Use direct child buttons with exactly one active choice. Give each tab and panel a unique ID. Respect the panel's `hidden` attribute in your CSS. Panels stay mounted so local state survives switching.

## Size to the labels

The default keeps all choices equally wide. For a short label beside a longer one, add `data-sizing="content"` to the group or tablist. The choices share any extra space. The same keyboard and drag interactions work in both directions of text.

```html
<div class="ss-segmented" role="group" aria-label="View" data-sizing="content">
  <button type="button" aria-pressed="true">List</button>
  <button type="button" aria-pressed="false">Thumbnails</button>
</div>
```

Keep the choices on a single row. The thumb follows the actual button centres, stretching briefly as it slides. Label colours follow the thumb. A change of direction carries its current speed into the next movement. A resize remeasures the targets without changing the selection. The preview position still counts choices, so `0.5` is halfway between the first two centres even when the buttons have different widths.

## Lifecycle

Controls mount automatically on document readiness. Use `Silsor.mountSegments(container)` after inserting new controls. Repeated mounting is safe. For programmatic selection use `Silsor.segmented(element).select(1)`. Call `.destroy()` on that controller before removing the control or replacing its buttons, then mount again if needed.

## Check the interaction

- Click a choice or use Left, Right, Home and End. Selection skips disabled buttons and stops at the ends. Tabs keep one tab stop. A button group keeps each button keyboard accessible.
- Drag from the active choice. The thumb and preview follow the pointer. The selected value stays unchanged until release. Escape, losing pointer capture or releasing well outside the control restores the original choice.
- Inside a popover, press Escape during a drag. The current choice keeps focus. Press Escape again to dismiss the popover.
- Resize a content-sized group while changing choices. At rest, the thumb should match the full width and position of the chosen button.
- Reverse a choice during a slide. The next movement begins where the previous movement left off.
- With system reduced motion or `<html data-motion="reduced">`, choices settle immediately. The thumb still tracks a direct drag.
- With short labels the control is 38 px high. Verify longer labels at the narrowest supported width. Allow enough space for every choice.
