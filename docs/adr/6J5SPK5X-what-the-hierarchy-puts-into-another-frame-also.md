# ADR-6J5SPK5X: What the hierarchy puts into another frame also moves there on the board

**Context.** The hierarchy panel shows the board as a tree, and dragging in it changes where an object belongs (issue #337). An object
belongs to the topmost frame its middle is in, which is decided again each time it is put down (ADR-6J0YKWCT). A drop in the tree names a frame and no
place on the board.

**Decision.** What is dropped into another frame moves so that its middle makes it belong there: not at all where it does already, else
to the nearest free place in the frame, or over something else where there is none. What is dropped out of all frames goes to the
nearest free place beside them. What a frame holds goes along. What goes into a group stays where it is, as when it is grouped on the board. What cannot get to
a place that makes it belong is refused with the reason: a frame that is not smaller, and a line stuck to something that stays. The drawing
order is the one the tree shows: where something is to lie behind a frame that nobody has ordered yet, that frame counts as ordered from then on.

**Alternatives.**

- Change only the frame and leave the object where it is. The next time somebody moves it, it would leave the frame again, or the rule of the
  middle would have to go, and nobody could see on the board what a frame holds.
- A tree that only shows and selects. Moving something into a frame far away was one of the reasons for the panel.

**Consequences.** The tree and the board always say the same, and there is no second way to store what belongs to what. The object can jump far, so
it is selected and brought into view after the drop, and one undo takes it back.
