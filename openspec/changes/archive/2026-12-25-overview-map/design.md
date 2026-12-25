# Design

## Context

`showAll()` in the engine fits all objects into the window. Every frame of the board draws all objects, so a board of 4,000 objects takes most of
the time of a frame already, and the map must add next to nothing while somebody pans or draws.

## Goals / Non-Goals

**Goals:** a map that costs nothing while it is hidden, and next to nothing during a drag or a pan.

**Non-Goals:** the others' pointers and views on the map, zooming on it, a size the user can change.

## Decisions

**The engine draws the map; Svelte only gives it a place.** `overview.ts` puts a canvas and an element for the view into the panel's box, as
`layers.ts` does with the board. It needs the objects, the pictures and the drawings, which the engine has.

**The picture is drawn late and the view moves alone** (a new record). A change of the objects asks for a new picture after a delay, and during a
drag that waits until the drag is over. Panning moves only the element. The delay grows with the time the last picture took, so that a room full
of people drawing on a large board spends no more than about a tenth of the time on it.

**The map shows the objects, not the view.** Its area is the box around all objects, and at least one window at 100%. Where the view reaches past it, the
rectangle is cut off at the map's edge, and a view far away from everything shows as a small rectangle at the edge nearest to it. Alternative: an area that holds
the view as well. It would change its scale while somebody pans, so the picture would have to be drawn again in every frame.

**A painter of its own.** Every type of object draws itself on a `Painter` already. The one for the map draws lines at least as wide as
can be seen, text as bars, and no shadows. A new type of object is on the map without more work.

**A drag on the map is a drag of the engine.** It is one more kind of gesture, so Escape gives it up, the quick bar hides and no other command runs meanwhile,
as while panning (ADR-6J3F77ZY).

**A press beside the rectangle goes there at once; one on it takes hold of it.** So the rectangle does not jump when it is dragged. A click on the rectangle
goes there when the button comes up.

**The keys belong to the page,** as those of Zen Mode do, because hiding the map is the page's matter. `1` works in Zen Mode, where Space, a drag and the wheel
move the view too. `2` has nothing to show there, since nothing is selected, and the map is a control, so neither does anything.

**The hint bar goes above the map when it would touch it, and the quick bar aside.** The map goes above the bottom bar where there is no room beside it, and does
not show at all in a window too low for it.

## Risks / Trade-offs

- [One object far away makes all others tiny on the map] → That is what the board is like; `1` shows the same.
- [The picture is a moment behind] → Only after the hand has let go, and by about a third of a second.
