# Interaction principles

## Keep the frame still

A person switching tools should still know where the work is. Give repeated controls a stable target. Reserve the side panel slot on a wide canvas. On a smaller one, let the panel occupy a separate row. Keep the user's place, selection and zoom.

**Check** the centre of the page before and after a tab change. It should stay at the same coordinates.

## Preview consequences immediately

While a thumb moves, the margin guide can show intermediate positions. Only commit the value when the user chooses one. Let Escape restore the previous choice during a drag. A preview should be safe to explore.

**Check** the guide follows the pointer while the saved percentage holds steady.

## Make movement explain the change

Carry a retained item and its title together. Show a copy leaving its source. Give a disappearing item time to shrink before its neighbours occupy the gap. A selected item keeps its identity across a reorder.

**Check** a reader can point to the source of a duplicate even after a sort.

## Let the next action win

Respond to a reversal from the current position. Stop outdated work. Remove a closing control from keyboard navigation immediately and let the visible exit complete. Give focus a predictable destination.

**Check** an open, close, open sequence ends open and accepts input immediately.

## Keep the outcome legible without motion

A change is also visible in the selected label, count, text or focus position. Give each control a name and a keyboard path. Make actions available without hovering. Respect reduced motion, including a change in system preference.

**Check** a reader can complete the task with motion reduced, using only the keyboard.

[Examples](index.html) · [Implementation notes](docs/motion.md)
