# Icon conventions

Use the [icon examples](../index.html#icons) to select a drawing and copy its inline SVG. The icons use the same [foundation styles](../ui/foundations.css) as the controls. They need no icon font, network request or runtime.

| Use | CSS | Size |
| --- | --- | --- |
| Inline status, compact menus | `data-size="small"` | 16 px |
| Buttons, navigation | `class="ss-icon"` | 18 px |
| Toolbar or larger control | `data-size="large"` | 20 px |

Draw inside a 24 × 24 view box. Leave a small optical inset, centre the visual weight, use rounded line endings and joins, and start with a 1.7-unit stroke. Use `currentColor` so state changes come from the parent control. Keep the hit area independent of the drawing. A standard icon button has a 36 px square target.

```html
<button class="ss-button" type="button" data-style="icon" aria-label="Add page">
  <svg class="ss-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14M12 5v14"/>
  </svg>
</button>
```

- A button with a visible label uses that label as its accessible name. An icon-only button needs a specific name such as “Add page”.
- Use the same drawing for the same action. Pair an ambiguous symbol with visible text. Use state attributes such as `aria-pressed` or `aria-expanded` to explain a toggle.
- Mirror a directional navigation arrow in a right-to-left layout. Keep symbols with a fixed physical meaning in their original orientation.
- Keep the centre fixed during hover and press. Provide a persistent shape or label for state changes when motion or colour is unavailable.

Check the icon at all three sizes in light, dark and forced colours. Tab to the button and verify the focus cue encloses the action.
