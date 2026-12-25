# ADR-6J5CE04Y: An object says which frame it is in, set by whoever puts it there, and a frame takes along what it holds

**Supersedes.** ADR-6HV1C5HJ

**Context.** Frames are named areas that hold objects (issue #80). It has to be settled which objects a frame holds,
on every board of a room alike, and what happens to them when the frame is moved or deleted. The first record on this
also said that frames lie below everything else and hold no frames, and that a frame has one grid of squares. Since
then a frame can be in a frame and can be given a place in the drawing order (ADR-6J0YKWCT), and it can have several
layout grids.

**Decision.** A frame is an object of type `frame` with a place, a size and a name. An object says which frame it is
in, in a property `frame` with the frame's id (ADR-6HRMMRE9); one that names a frame that is not there is in none.

The browser that adds, moves or resizes an object sets the property in the same step: the topmost frame that the
middle of its box is in, for a group the middle of the whole group. Drawing or resizing a frame takes in what lies in
it and is in the same frame as it, or like it in none. Moving a frame takes along all it holds and takes nothing in.

What sticks out of a frame is not cut off. Deleting a frame deletes what it holds, but not what is locked; Remove
frame takes the frame alone.

Frames in frames follow the same rule for their middle, with what ADR-6J0YKWCT adds. A frame lies below what is on the
board until somebody gives it a place in the drawing order, which is in that record too.

A frame's grids are a list in its property `grids`, the same for everybody. The visible ones replace the board's grid
inside the frame and are counted from its sides, so that they move along with the contents that lie on them.

**Alternatives.** Deriving what a frame holds from where things are, with no property: nothing to keep up, but a frame
moved over an object would carry it off, and two frames that overlap would argue about it. A list of contents in the
frame: two people who drop something in at the same time would undo each other, as the last value of a property wins.
Cutting off what sticks out: tidy, but it hides work, and hit testing and both exports would need it too.

**Consequences.** The server knows nothing about frames. When one person drops an object into a frame while another is
moving that frame, the object belongs to it but stays where it was dropped. Two people who change the grids of one
frame at once keep only the last list.
