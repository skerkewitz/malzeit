# ADR-6J3WQSQ7: The overview map is drawn late, and only its rectangle moves with the view

**Context.** The overview map (issue #87) shows all objects small and the view as a rectangle. The board itself draws every object in every frame, so on a
board of 4,000 objects a frame has no time to spare for drawing them a second time.

**Decision.** The engine draws the map's picture a third of a second after a change of the board, and later still where drawing it takes long. During a drag it waits for the end. The
view is an element over the picture, and panning and zooming move only that. The map's area is the box around all objects, and at least one window at 100%; it does not grow when the view leaves it.
Then the rectangle ends at the map's edge. Objects draw themselves through the same `Painter` as on the board, with one that keeps lines visible and makes bars of
texts.

**Alternatives.** Drawing the picture in every frame: panning a large board would take about twice as long. A box for each object in place of its drawing: cheaper, but a
sketch made with the pen could not be recognised. An area that always holds the view too: its scale would change while somebody pans, and the picture would have to be drawn
again each time. A copy of the board's canvas scaled down: that has only what is in the window.

**Consequences.** The map is a moment behind. A new type of object is on it without more work, and whatever changes how an object looks has to go through
the engine's `sceneChanged`, or the map keeps the old look. One object far away makes the others tiny on the map, as it does when the whole board is shown.
