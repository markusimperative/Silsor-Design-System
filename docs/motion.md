# Motion and accessibility

Movement answers a question. Where did the new item come from? Which setting changed? What can I still interact with? Keep the surrounding page still so the answer is easy to see.

## Timing

| Interaction | Default | Behaviour |
| --- | --- | --- |
| Hover and focus feedback | 145 ms | Change colour and border within the same bounds. Show the focus ring immediately. |
| Panel or switch | 170 ms | Move a short distance. On reversal, start at the current position. |
| Segmented selection | 195 ms plus 65 ms times the square root of the distance in segments, capped at 320 ms | Follow the drag directly. Ease into the chosen position after release. |
| Removal | 165 ms | Shrink and fade the departing item before neighbours take its place. |
| Reorder and insertion | 360 ms and 220 ms | Move surviving items. Start the new item 90 ms into that phase. |
| Duplication | 485 ms | Let the copy separate from the source with a shared highlight. |

Use [foundation variables](controls.md#foundations) for simple transitions. The segmented control calculates the duration from the remaining distance. Collection timing lives next to the keyframes in [collection.js](../ui/collection.js).

## Respect user preferences

The system preference for reduced motion takes precedence. Set `document.documentElement.dataset.motion = 'reduced'` to reduce motion within your application too. Remove that attribute to follow the system again. Keep the final state, live announcements and focus changes available without animation.

When adding a control, avoid depending on a transition ending to commit a value. A cancelled animation, a hidden tab or a zero duration must leave the interface usable. Preserve the selected state in the DOM and provide a tap or keyboard alternative to dragging.

## Manual checks

1. Open the [catalogue](../index.html) at desktop width and 390 px. Switch between tabs and verify the surrounding controls stay in place.
2. Use Tab, arrow keys and Space. Check the focus indicator in light and dark themes. Check that controls remain distinguishable in forced colours.
3. Drag a selection partway, then press Escape. Try a fast reversal. Confirm the preview returns to the last committed value.
4. Open a popover, change the viewport size and press Escape. Check focus returns to its trigger. Open and close each side panel rapidly.
5. On a touch screen, try a vertical scroll starting on a segment, a horizontal drag and a tap. Each gesture should do one thing.
6. Duplicate, sort and remove items in quick succession. Look for misplaced items, lost focus or an unclickable overlay.
7. Enable reduced motion and repeat. Check that every final state is still clear. Run the [browser checks](../tests/index.html) and inspect any failure.
