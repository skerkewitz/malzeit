# ADR-6J0YKWCT: A frame can be in a frame, and stands in the drawing order as one thing once somebody gives it a place

**Context.** A frame holds what is put down in it and lies below everything else, and frames hold no
frames (ADR-6HV1C5HJ). Areas in areas are needed (#329): an inner one should move along with the outer one, a
subgraph in a subgraph should keep its place, and a frame should be able to cover something. It has to
be settled when a frame is in another, what two people do to each other who put frames into each other at once,
and how nested frames are drawn. Boards of older versions must look as they did, also in a room, where
nobody migrates them.

**Decision.** A frame gets the property `frame` as every object has it, set in the same way: when it is
drawn, moved or resized, by the middle of its box. It goes only into a frame with a larger area, never into
itself or what it holds. Frames that lie on each other stay apart until one of them is changed.
Every command on what a frame holds works through all levels. What stays when a frame is deleted or removed
goes to the frame around it.

Two people can still make a circle. Then the frame of the circle with the lowest id counts as being in none. The
property stays as it is, and every reader applies the rule.

Each object keeps its one order key (ADR-6HRMMRE9), and what a frame holds lies in front of it. A frame
that nobody has ordered lies on the floor of the board, or of the ordered frame it is in: below everything
there, an inner one in front of the outer one. What it holds is compared by key with what lies beside it.
Ordering a frame, with any of the four commands, gives it `layer`. From then on it is compared at its own key as
one thing with all it holds, and what it holds is ordered among itself. An object whose key is below
`B` with 25 zeros lies behind the frames on the floor; Send to back gives such keys where a frame is to be
covered. What leaves an ordered frame gets a key directly in front of it, what comes in one on top.

The board and exported pictures do not draw the title of an inner frame. The frame keeps its name, which the
inspector shows and changes.

`testdata/frames/` holds cases for the circles and the order, which the app and the agent's tool both run.

**Alternatives.** Comparing keys only among the things in the same frame, for all frames: simpler, with no
`layer`. But on boards of older versions what a frame holds lies between objects that are in none, so they would
look different, and an arrow between two frames would vanish behind one of them. A migration when a file is
opened would not reach a room, whose server knows no objects. Refusing a circle on the server fails
for the same reason. Frames of any size in each other: two frames of the same size dropped on each other would
swallow one another by chance. Hiding titles by a setting per frame: one more thing to set, for a title that
stands inside another frame's content each time.

**Consequences.** The file format goes to version 19. A frame can be on the floor or a layer, which the
drawing order, hit tests and the agent's tool have to know. A frame that was ordered stays a layer;
Send to back puts it behind the frames beside it but does not take the property away. An object that
leaves a frame on the floor keeps its key and so its place. Two people who order a frame and move something
into it at once can end with that object lower in the frame than they saw, never lost.
