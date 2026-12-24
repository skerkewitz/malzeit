# ADR-6J13PW9N: The agent's tool works out places in a frame, and a frame it moves takes along what it holds

**Context.** Every place in a room and a file is one on the board. A coding agent that filled a frame had to add the
frame's place to each object, and when it moved a frame, what the frame held stayed behind, unlike in the browser. Making
one frame taller and moving the ones below it down meant new places for more than a hundred objects (issue #328).

**Decision.** The tool does the sums before it sends a change, so the room, the file format, the server and the browser
app keep places on the board. `"relative": true` beside the `add` or `set` of one patch says that its places count from
the top left corner of the frame the object is in after the patch. Setting the `x` or `y` of a frame always takes along
what it holds, through all levels and locked objects too, as moving it in the browser does; its size alone moves
nothing. A place on the board that the same list gives an object wins over going along, on each axis and wherever it
stands in the list. `read --relative` gives and marks places the way a patch takes them.

**Alternatives.** Places relative to the frame in the room and the file: moving a frame would be one small change, but
every reader of a place would have to know the frames, and boards of older versions would need both kinds. One option for
the whole change: a list could not place some objects in a frame and others on the board. Taking the contents along only
when asked: nothing would change for lists written before, but the agent would have to know a rule that the browser does
not have, and forgetting the word would tear a drawing apart.

**Consequences.** A list that moves a frame and gives everything in it a place on the board, as the skill told agents
before, ends as it did; one that moved a frame and meant to leave the contents has to give them their places.
A relative place needs its frame to come before it in the list. The tool sends every object that went along, so a
frame with much in it makes a large change, as it does from a browser.
