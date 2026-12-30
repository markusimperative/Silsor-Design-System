# Design decisions

Record the reason for a decision when reversing it could change how someone works. Keep the observable check alongside the reason.

| Decision | Why | How to check |
| --- | --- | --- |
| One control supports groups and tabs | A setting changes a value. A tab changes the panel the user can reach. The shared gesture keeps both familiar. | A group exposes pressed state. Tabs have one tab stop and exactly one visible panel. |
| A desktop panel is 200 px wide by default | A stable edge lets people switch tools without having to relocate the document. | Check both sides, long labels and a narrow container. |
| Preview and commit are separate events | Intermediate thumb positions are useful for feedback and unsafe for saving. | Drag between choices, then press Escape. No committed change should fire. |
| Use a shared highlight during duplication | The temporary connection explains where the new item came from. | Follow the source in both a row and a grid while changing direction. |
| Use native controls for ordinary actions | Labels, focus and keyboard operation remain familiar. | Tab to each control, check its name, then activate it without a pointer. |
| Keep persistent actions outside switching tool groups | Users can reach either side panel at the same location while changing tools. | In [Field journal](workspace.html), switch groups rapidly and check the Pages and Edit buttons stay still. |
| Track reading position separately from selected rows | A reader can scroll away from a group of selected pages without intending to change the selection. | Select two pages, scroll to a third and verify which pages the move controls affect. |
| Keep page identity independent of its order | Renumbering after a move can send readers back to a different page. | Save a reading point, move the page and restore the snapshot using its original key. |
| Keep examples independent | A developer can inspect, reuse and test a component offline using ordinary files. | Open the catalogue and checks from a fresh copy without network access. |

## Contextual editing and review

- Keep tool groups mounted so a new selection can reuse controls and disclosure preferences. Let one outer panel animate the height.
- Use browser ranges to measure words and lines. Native editing still handles composition, undo, touch handles and ambiguous line endings.
- Move the margin tag with the measured text on every frame. Reserve easing for opening the review and comparing alternatives so the tag never trails a scroll.
- Separate a user's navigation request from an update to the current reading position. This prevents a scroll from triggering another scroll.
- Let the host signal activity and completion explicitly. A label keeps the states understandable when motion is reduced or colour is unavailable.

## Interruption and continuity

- A gesture gets the first Escape. A second Escape can dismiss the host. A single key should reverse one decision.
- Filtering and removal share a focus rule. Search the previous order for an enabled neighbour, favouring the next item at equal distance. Respect an explicit focus target set by the host.
- A cover identifies the moving object. Keep its original title readable during separation. Only the new title appears at the destination.
- The active input and the preferred layout are independent. Delay layout changes until release. A keyboard user retains a visible focus cue even in a touch layout.
- A dialog isolates a temporary task and keeps focus inside until its exit finishes. A nested menu moves focus back one level at a time. Test Escape while either is opening.
- Find stores the reading point once per search. Painting ranges leaves the underlying text nodes available to the host. Clear the query after several matches and confirm both the zoom and the original position return.

## Keeping the library small

A new pattern belongs here when it solves a recurring problem independently of an application's data model. A specialised workflow can demonstrate a pattern using fictional content. Its application logic stays with the application. When a change fits an existing control, extend its example and tests before adding another abstraction.
