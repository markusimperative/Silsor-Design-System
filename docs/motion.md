# Motion and accessibility

Movement answers a question. Where did the new item come from? Which setting changed? What can I still interact with? Keep the surrounding page still so the answer is easy to see.

## Timing

| Interaction | Default | Behaviour |
| --- | --- | --- |
| Hover and focus feedback | 145 ms | Change colour and border within the same bounds. Show the focus ring immediately. |
| Switch or popover | 170 ms | Move a short distance. On reversal, start at the current position. |
| Mirrored panels | 220 ms in, 160 ms out | Arrive from 9 px with ease-out. Retreat 10 px with ease-in, fading over 150 ms. |
| Adaptive height | 220–320 ms | Move the lower edge based on the change in height. Scroll inside the panel at its limit. |
| Segmented selection | 209 ms plus 6 ms times the square root of distance in CSS pixels, capped at 325 ms | Follow the drag directly. Stretch up to 16 px in transit and retain momentum on interruption. |
| Removal | 165 ms | Shrink and fade the departing item before neighbours take its place. |
| Reorder and insertion | 360 ms and 220 ms | Move surviving items. Start the new item 90 ms into that phase. |
| Duplication | 420 ms separation, 390 ms travel | Share one highlight, return the original over 245 ms and bring in the copy label at the destination. Alternate grid rows follow 54 ms later. |
| [Inspector](inspector.md) | 260 ms between tools | Let the outer panel adjust height once. Keep the header and width fixed. |
| [Text anchor](text-anchor.md) and [annotations](annotations.md) | Immediate tracking, 145 ms feedback and 170 ms quote resizing | Match the current text position while scrolling. Fade the review controls and keep the original text still. |
| [Outline](outline.md) | Short disclosure transition | Keep the current row in view and avoid moving focus when the reader scrolls. |
| [Activity](activity.md) | 1150 ms processing cycle, 1500 ms loading cycle | Change the label at once. Stop the loops on completion, error or reduced motion. |
| Grid boundary | 265 ms | Let adjacent items leave one row and arrive on the next without cutting across the grid. |
| Ribbon | 145 ms fade, 170 ms slide, 270 ms compact height | Keep the group selector and panel controls still. Make departing tools inert immediately. |
| Nested menu | 260 ms | Move between levels while the lower edge follows the new content. Restore focus one level at a time. |
| Modal preview | 380 ms, or 210 ms without a visible source | Map the preview to the original bounds. Reverse from the live position and restore the source once. |
| Selection and reorder | 145 ms marker, then collection motion | Keep the order unchanged during the drag. Move the selected group on release. |
| Reader | 220–410 ms | Animate a page jump or zoom around the reading point. Let ordinary scrolling take over immediately. |

Use `--ss-feedback` for colour changes, `--ss-slide` for short travel and `--ss-preview` for simple preview transitions. The panel uses `--ss-panel-in`, `--ss-panel-out` and `--ss-panel-fade-out`. Use [foundation variables](controls.md#foundations) for simple transitions. The segmented control calculates the duration from the remaining distance. Collection timing lives next to the keyframes in [collection.js](../ui/collection.js).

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
7. In Appearance drag the selected theme, then press Escape. The first Escape cancels the gesture and the second closes Appearance. Check [input and focus](input.md) with a keyboard and a touch override.
8. In the [Field journal](../workspace.html), select two pages and scroll to a third. Move the pair, filter by title, then clear the filter. Confirm each page retains its content and hidden pages keep their slots.
9. Search for “water”, visit a result and press Escape halfway through opening its preview. Close Find and check the page, zoom and scroll position. Open Options and choose Appearance. Use Escape twice to return via the parent menu.
10. Open a review, change zoom and follow a passage from Navigation. Check that the tag stays with the words and the frame stays still.
11. Switch between image, paragraph and selection tools before the previous transition finishes. Check focus, height and disclosure memory.
12. Enable reduced motion and repeat. Check that every final state is still clear. Run the [browser checks](../tests/index.html) and inspect any failure.
