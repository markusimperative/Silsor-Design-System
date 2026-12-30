# Activity feedback

Use a status beside the operation it describes. Processing shows a pulse of vertical bars while work is happening. Loading shows dots filling in sequence while a resource is on its way. Idle, complete and error each have a separate static mark.

Load [foundations.css](../ui/foundations.css), [activity.css](../ui/activity.css) and [activity.js](../ui/activity.js).

```html
<span id="status" class="ss-activity">Ready</span>
```

```js
const status = Silsor.activity(document.getElementById('status'))
status.set('processing', 'Checking notes')
// When the task finishes
status.set('complete', 'Notes checked')
```

- Use `idle`, `processing`, `loading`, `complete` or `error` with an optional plain-text label. Read the current phase with `state`. Repeated identical and unknown states return false without a new announcement.
- The host starts the work and decides when it ends. Cancel stale operations in the host. A fast result can go directly to complete. Avoid making people wait for a cycle to finish.
- A single polite status remains mounted. Keep error text actionable and put any Retry button beside the status. Focus stays with the current control. Reserve room in the parent for the longest label.
- `destroy()` restores the original content and attributes. No timers, data storage or network calls are required.

Try all five states in the [catalogue](../index.html#activity). Switch away from loading, then enable reduced motion. Verify the icon and text still communicate each state.
