# ADR-6J3C6DPN: The agent's undo keeps an object it added once somebody else changed or used it

**Context.** A coding agent takes its last change back with `undo`. An object the change had added was removed as it
was then, so a note went with the words that somebody else had written in it, and the tool did not say so (issue #387).
For a property the agent had set, the tool already left what others changed since. A room does not keep who set a
property.

**Decision.** `undo` keeps an object the agent added when somebody else changed it, and names what they changed: text,
style, place, size, lock, group or frame. It keeps one that others did not change but use, and says for what: somebody
else stuck a connector to it, or put something into it when it is a frame. Everything else that the change added goes.
The drawing order alone does not count, nor do the stuck ends of a connector and the frame they lead it into, as a
browser changes those when somebody arranges or moves something else.

The part of the tool that stays in the room keeps each object as the agent's own changes left it, and compares the
board with that. The agent's later changes are therefore its own, and a value that somebody changed and set back counts
as untouched. What `undo` puts back counts as the agent's only if it was before.

**Alternatives.** Removing the object and saying so: the board gets as clean as before the change, but the words are
gone for everybody, and only the agent knows. Noting who sent each change: a lost connection leaves a gap, as the room
then gives only the board, and it does not see when something is set back. Keeping also what a kept object is connected to
or lies in: less would come apart, but one word in one box could keep a whole drawing that was to go.

**Consequences.** After an undo a kept box can stand without the arrows and the frame that were drawn with it. What stays
in a frame that goes belongs to the frame around that one. The change counts as taken back, so another `undo` goes on
with the one before it; the agent removes what was kept with a change of its own if its user wants that. The app's undo stays
as it is.
