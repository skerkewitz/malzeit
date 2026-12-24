# ADR-6J3F77ZY: Escape gives up every drag, and everything it changed goes back

**Context.** Escape gave up a polygon and a node dragged in a mind map, and was ignored in every other drag (issue #390). Three drags
had no obvious answer: the eraser takes objects off the board before the button comes up, moving the view changes nothing on the
board, and a press can do something before the drag begins, such as end writing.

**Decision.** One rule for every tool: after Escape the board, the selection and the view are as they were when the button went
down, and what the button still does is ignored. So the eraser brings back what the drag took, a pen stroke is dropped, and the view goes
back when it was moved or zoomed. With several things begun, Escape ends the innermost: during a drag while cropping only the drag, and
with the button held for a polygon's corner only that corner, and while panning in Zen Mode (ADR-6J3F3EKB) only the pan. What the press itself ended stays ended: a text that was written is kept
(ADR-6J34TPM6). The engine does this for all tools, by showing the shared board again, so that what others in a room changed meanwhile
stays.

**Alternatives.** The eraser only stops and what it took stays off: Escape would then do two opposite things, and stopping is what
letting go does. Ignoring the key while the view is moved, since the view is no change of the board: one exception to remember, and
the user would have to find the place again. Escape during a polygon's press gives up all of it: corners set before would be lost
to a key that is about this press.

**Consequences.** A drag has no step in the history until the button comes up, and a new tool must not record earlier. The line with the
keys names Escape during every drag, also with the pen, where there was none before. A second Escape does what it does without a drag.
