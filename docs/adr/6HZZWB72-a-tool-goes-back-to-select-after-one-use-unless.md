# ADR-6HZZWB72: A tool goes back to Select after one use, unless the lock in the toolbar keeps it

**Context.** Tools stayed active until another was picked. Usually the next step after drawing a shape is to
move, style or connect it, and that took a press of V each time. Miro goes back to Select after every object,
which is as annoying for someone who draws several in a row. malzeit cannot know which is wanted.

**Decision.** After one object, the shape, connector, frame, text and note tools go back to Select with that
object selected, and so does the lasso once it caught something. The pen and the eraser always stay. A lock
at the start of the toolbar, key Q, keeps every tool active; it is off at first, and the browser remembers it.

The seven words for a new arrow (ADR-6HXDHHVG) are in the connector tool's row only while the lock is on. With
the lock off, the new arrow is selected and its quick bar offers the same words under Word.

**Alternatives.** Always staying or always going back: each is wrong for half of the cases. Keeping the
connector's row open after the arrow so that the words stay one click away: a tool's row without its tool, in
the place the quick bar may need. Leaving the connector tool out: V after every arrow, the problem to solve.

**Consequences.** With the lock off, a word takes two clicks instead of one. Picking a colour right after
drawing changes the new object as well as the next ones, since it is selected. The frame tool, which
always went back, now stays with the lock on.
