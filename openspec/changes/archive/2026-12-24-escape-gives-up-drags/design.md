# Design

## Context

Every tool has a `cancel`, made for a pointer that is lost: the pen keeps its stroke then and the eraser records what it took.
The board keeps the shared board apart from what a drag shows (`Board.live`), and nothing is recorded before the release.

## Decisions

- **The engine gives up, not each tool.** It knows the press and takes the drag away from the tool (`Tool.giveUp`, else `cancel`),
  shows the shared board again (`Board.reset`), and restores the selection and the view it kept. What others changed meanwhile is on
  the shared board, so it stays without a rule of its own. A tool that is added later is given up without more code.
- **Work in progress besides the drag stays.** Cropping and an open edit of a source hold changes that are not recorded. Those are kept
  at the press and shown again.
- **Escape is caught before anything else on the page** gets it: the focus can be in the source editor or in a field of the inspector
  while the board is dragged. Its repeats are swallowed too, or holding it would clear the selection next. A modal dialog keeps it.
- **The gesture ends at once**, as when somebody deletes what is dragged. The button that is still held does nothing any more.
- **Moving the view is given up as well**, so that there is one rule (ADR-6J3F77ZY).
- **The hint belongs to the engine**, which reads the key. It shows once the pointer has moved past a click, or every click would make the
  line flash.

## Risks / Trade-offs

- The line now shows during every pen stroke. Key hints in the menu switches it off.
