# ADR-6HV1C5HJ: A frame lies below everything else and holds what is put down in it

**Context.** Frames are named areas that hold objects (#80). It has to be settled which objects a
frame holds, on every board of a room alike; how a frame stands in the drawing order; and what happens
to its contents when it is moved or deleted. A board has one grid for everybody (ADR-6HTW09ZS), with
frames meant to have their own.

**Decision.** A frame is an object of type `frame` with a place, a size, a name and, if it has a
grid, the size of its squares. An object says which frame it is in, in a property `frame` with the
frame's id (ADR-6HRMMRE9); one that names a frame that is not there is in none.

The browser that adds, moves or resizes an object sets the property in the same step: the topmost
frame that the middle of its box is in, for a group the middle of the whole group. Drawing or
resizing a frame takes in what lies in it and is in no other frame. Moving a frame takes nothing in.

Frames lie below everything else, so none can hide what is on the board, and frames hold no frames.
What sticks out is not cut off. Deleting a frame deletes what it holds, but not what is locked;
Remove frame takes the frame alone.

A frame's grid replaces the board's inside it and is counted from the frame's corner, so that it moves
along with the contents that lie on it. It is the same for everybody.

**Alternatives.** Deriving what a frame holds from where things are, with no property: nothing to keep
up, but a frame moved over an object would carry it off, and two frames that overlap would argue about
it. A list of contents in the frame: two people who drop something in at the same time would undo each
other, as the last value of a property wins. Cutting off what sticks out: tidy, but it hides work, and
hit testing and both exports would need it too. Frames in frames can come later: a frame would get the
same property.

**Consequences.** The file format goes to version 10, so an older malzeit neither opens a new board nor
joins its room. The server does not change. When one person drops an object into a frame while another
is moving that frame, the object belongs to it but stays where it was dropped.
