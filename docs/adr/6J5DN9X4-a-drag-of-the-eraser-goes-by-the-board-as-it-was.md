# ADR-6J5DN9X4: A drag of the eraser goes by the board as it was at the press

**Context.** The eraser took everything under the pointer, so a click on a highlighter stroke over a filled box removed both (issue
#497). It now takes the topmost object only. In a drag that alone is not enough: once the stroke is gone the box is on top, and the next
small movement of the hand would take it as well, even in what was meant as a click.

**Decision.** At each place of a drag the eraser takes what was on top there when the button went down, and nothing more once that is
off the board. In a room it takes the object only while it is still there, touched by the pointer and not locked: what others
deleted, moved away, locked or added since the press is left alone, and nothing below or above is taken in its place.

**Alternatives.** The topmost object of the present board at each step digs through a pile with a trembling hand. One object for each drag
would end the wipe across several strokes. Waiting until the pointer has left the object erased before the next one can go depends on the
speed of the hand and on how the browser reports it. Erasing an object that somebody moved away by its old place would take something
that is not under the pointer.

**Consequences.** What shows faint before the press is what a click removes. To get through a pile, one clicks once for each object. The tool
keeps a copy of the list of objects for the length of a drag; the objects themselves are not copied.
