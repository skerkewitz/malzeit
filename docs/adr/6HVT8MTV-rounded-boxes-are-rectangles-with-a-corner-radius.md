# ADR-6HVT8MTV: Rounded boxes are rectangles with a corner radius

**Context.** ADR-6HPC35GD made every shape an object of type `shape` with a kind, and `roundrect`
was one of the kinds, its corners a sixth of the shorter side and 24 units at most. Issue #169
asks for a radius the user sets, the same for all four corners or for each one, that stays when
the shape is resized, so that boxes of different sizes match and a pill can be drawn. A changed
property in a room is merged on its own and its last value wins (ADR-6HM0645P), and every format
a release wrote has to be read by every later one.

**Decision.**

- A shape of kind `rect` may hold `radius`, in canvas units: a number for all four corners, or a
  list of four (top left, top right, bottom right, bottom left) when they differ. Each value is
  between 0 and 9999. Without `radius` the corners are sharp. Only rectangles draw it; changing
  the kind takes it away, and one left on another kind by two changes meeting in a room is kept
  and not drawn.
- The radius is one property. When two people change different corners of one rectangle at once,
  the last change wins for all four.
- `roundrect` is no longer a kind. The shape chooser keeps Rounded box as an entry that draws a
  `rect` with a radius of 16. A `roundrect` read from anywhere (a file, the clipboard, the
  browser's storage, a room) becomes a `rect` with the radius it was drawn with, so it looks the
  same; from then on its radius no longer follows its size.
- Where the corners of a side do not fit on it, all four are drawn smaller by the same factor, as
  CSS does; the stored values stay.
- Format version 13 holds shapes this way, so a malzeit before it refuses a board with a radius
  instead of dropping it (ADR-6HRH9KN6).

**Alternatives.**

- Four properties, one per corner: two people changing different corners would both keep their
  change, but every rectangle with round corners would carry four fields for a rare case.
- Keeping `roundrect` as a kind with an adjustable radius: two kinds would draw the same outline,
  and turning one into the other would mean changing a value the user cannot see.
- A radius as a share of the shorter side: it would follow the size, which is what the issue wants
  to get rid of.

**Consequences.** Rectangle and Rounded box are one kind, so a rounded box takes every change a
rectangle takes, and its corners are a matter of one property. Readers need the migration step
for `roundrect` forever. A malzeit before format 13 cannot open a board written by a newer one.
This amends ADR-6HPC35GD, which lists `roundrect` as a kind.
