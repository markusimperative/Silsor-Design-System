# Controls

## Foundations

Load [foundations.css](../ui/foundations.css) first. It defines CSS custom properties on the root element. Set the following attributes on `<html>` when the user changes a preference. Your application decides whether to persist it.

| Attribute | Values | Default |
| --- | --- | --- |
| `data-tone` | `light`, `dark`, `system` | Follow the system colour scheme |
| `data-accent` | `blue`, `violet`, `rose`, `amber`, `green`, `slate` | Blue |
| `data-motion` | `reduced` or omit | Respect the system motion preference |

Use each property for its intended role. A theme can change the controls while leaving document colours intact.

| Role | Properties |
| --- | --- |
| Action and its foreground | `--ss-action`, `--ss-on-action` |
| Selection background and label | `--ss-quiet`, `--ss-accent-ink` |
| Workspace, controls and elevation | `--ss-page`, `--ss-surface`, `--ss-shadow` |
| Primary and secondary text | `--ss-title`, `--ss-secondary` |
| Separators, input boundaries and focus | `--ss-line`, `--ss-line-strong`, `--ss-ring` |
| Interface and reading fonts | `--ss-font`, `--ss-reading` |
| Spacing and shape | `--ss-gap`, `--ss-radius`, `--ss-radius-panel`, `--ss-panel-width` |
| [Motion](motion.md) | `--ss-ease`, `--ss-feedback`, `--ss-slide`, `--ss-preview` |

## Native controls

Include [controls.css](../ui/controls.css). These controls work without a script. Use labels for form fields, a name for every icon button and a clear primary action.

```html
<label>Title <input class="ss-input" value="Morning light"></label>
<label><input class="ss-switch" type="checkbox" role="switch" checked> Show guides</label>
<label>Opacity <input class="ss-range" type="range" min="0" max="100" value="85"></label>
<button class="ss-button" type="button" data-style="quiet">Cancel</button>
<button class="ss-button" type="button" data-style="primary">Save</button>
<button class="ss-button" type="button" data-style="icon" aria-label="Add page">
  <span aria-hidden="true">+</span>
</button>
```

- The default button has a border. Reserve `primary` for the main action. Use `quiet` for a secondary choice and `icon` for a 36 px square target.
- For a persistent toggle button, update `aria-pressed`. For a disclosure, use `aria-expanded` and `aria-controls`. [Panels](panels.md) manage disclosure state for you.
- Use the native `disabled` property when an action is unavailable. Keep keyboard focus visible and leave room for the focus outline.
- Read a switch from `checked`. For a range, preview on `input` and save on `change`. Let the browser handle keyboard input.

Try the [control examples](../index.html#controls) or choose a [segmented control](segmented.md) for mutually exclusive options.
