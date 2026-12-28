# ADR-6JDZVTSS: An agent points with its pointer and a laser trail, and moves nobody's view

**Context.** An agent explains in its own window what stands on a board in another one (ADR-6HYG7N48). To say which box it means, it could only describe
it, or draw a mark that has to be taken away again (issue #542). A room passes on pointers and laser trails without keeping them
(ADR-6J41JTXY). Three looks were tried in a room: the pointer standing still, a trail round the object, and both.

**Decision.** `room.py point` shows both: the agent's pointer comes in, draws a laser trail round the object and rests beside it, 5 seconds at each object. It
uses the `presence` messages a browser sends, so nothing changes in the server, the browser app or the file format. The tool never moves
anybody's view. Its answer says who does not have the place in view, and whose view it does not know, so that the agent can say in words where to
look.

**Alternatives.** The pointer alone: a small dot, easily missed by somebody who looks over from another window. The trail alone: it does not say who points,
while the pointer carries the agent's name. Drawing a mark: a change of the board, with a place in the history and in saved files. Moving the
others to the place: people draw while the agent talks, and a view that moves under the hand spoils a stroke. A message type of its own: an
older server refuses it, and presence holds all that is needed. Asking the server for everybody's view: it keeps none.

**Consequences.** Somebody who has not moved since the agent joined counts as not known. The command returns when the pointing is over, so an agent says its
words first. The tool holds the times by which a trail fades (`web/src/engine/laser.ts`) to keep it whole; when those change, `pointing.py` has to follow. A
tool that is killed hard leaves its pointer until the server notices, up to 40 seconds, as a browser that crashes does.
