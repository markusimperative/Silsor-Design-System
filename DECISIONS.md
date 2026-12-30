# Design decisions

Record the reason for a decision when reversing it could change how someone works. Keep the observable check alongside the reason.

| Decision | Why | How to check |
| --- | --- | --- |
| One control supports groups and tabs | A setting changes a value. A tab changes the panel the user can reach. The shared gesture keeps both familiar. | A group exposes pressed state. Tabs have one tab stop and exactly one visible panel. |
| A desktop panel is 200 px wide by default | A stable edge lets people switch tools without having to relocate the document. | Check both sides, long labels and a narrow container. |
| Preview and commit are separate events | Intermediate thumb positions are useful for feedback and unsafe for saving. | Drag between choices, then press Escape. No committed change should fire. |
| Use a shared highlight during duplication | The temporary connection explains where the new item came from. | Follow the source in both a row and a grid while changing direction. |
| Use native controls for ordinary actions | Labels, focus and keyboard operation remain familiar. | Tab to each control, check its name, then activate it without a pointer. |
| Keep examples independent | A developer can inspect, reuse and test a component offline using ordinary files. | Open the catalogue and checks from a fresh copy without network access. |

## Keeping the library small

A new pattern belongs here when it solves a recurring problem independently of an application's data model. A specialised workflow can demonstrate a pattern using fictional content. Its application logic stays with the application. When a change fits an existing control, extend its example and tests before adding another abstraction.
