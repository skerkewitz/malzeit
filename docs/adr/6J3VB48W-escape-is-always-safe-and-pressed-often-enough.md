# ADR-6J3VB48W: Escape is always safe, and pressed often enough leads back to the plain board

**Context.** Escape ended most things, but every spec said so only for its own part (issue #457). A drawing tool stayed active, so somebody
who was lost pressed Escape and the next click still drew. Following a person did not stop. Nothing made a new feature take part.

**Decision.** Each press of Escape ends the innermost thing going on and never changes or loses anything finished. Pressed often
enough, it leads to the board with its controls, Select active and nothing selected. The order is in the spec `giving-up` and nowhere else: a drag
or anything unfinished, what is open, Zen Mode, the group and the selection, the tool, following a person. The tool goes to Select with the tool selection
lock on too, and the lock stays on. Following ends last, because it does not stop anybody from working on the board. A key held
down counts as one press. The dialog "This room uses a newer malzeit" is the one exception, as there is no board to go back to.

**Alternatives.** The lock keeps the tool against Escape: the rule would fail for whoever switched the lock on and forgot it, which is who
gets lost. Escape opens the lock too: that is a setting, and finished. One press ends everything: a press too many would then cost the selection
and the tool at once. Closing pinned quick bars too: they are pinned to stay.

**Consequences.** Whoever sketches with the pen and presses Escape once too often presses `P` again. Every new tool, panel or mode adds its line to the
states in `web/e2e/escape.spec.ts`, which presses Escape until nothing changes and compares the board. What Escape does in a field (ADR-6J34TPM6),
during a drag (ADR-6J3F77ZY) and to the selection after writing (ADR-6J38DJX5) stays.
