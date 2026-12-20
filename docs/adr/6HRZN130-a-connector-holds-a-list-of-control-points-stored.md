# ADR-6HRZN130: A connector holds a list of control points stored relative to its ends

**Context.** ADR-6HRP3AY2 gave a connector one `bend` distance and rejected a list of bend
points, because points would have to be moved when a target moves, a change every browser would
send and that would race (ADR-6HRMMRE9). One bend cannot draw the connectors of an ordinary
flowchart, and a bend cannot be taken out again (issue #117). The brainstorm
`docs/brainstorm/connector-control-points_2026-12-20.md` found that the race only happens when
a browser rewrites stored points as a shape moves; points stored relative to the ends are worked
out on every board from where the ends are, as stuck ends are, and nothing is sent.

**Decision.** A straight or curved connector has an optional property `via`: a list of control
points `{ t, dx, dy }`, ordered by `t` with `0 < t < 1`. A point lies at
`start + t · (end − start) + (dx, dy)`, so it follows each end by a share of that end's
movement, more the nearer it lies to that end, and its offset stays in canvas axes. Straight
means sharp corners at the points, curve a centripetal Catmull–Rom line through them. `via` is
one property in a room, set whole; the last edit wins (ADR-6HM0645P). Elbows keep `bend` as the
offset of their middle segment and have no points. A curve of format 5, with `bend` and no
`via`, is read as one point at `t = ½`, `bend` off the line to its left; the object is not
rewritten when it is read, and the first edit of its points or route writes `via` and removes
`bend`. Boards are written in format version 6.

**Alternatives.** Points fixed on the canvas: lines double back past old points once a box moves
far. Offsets that turn with the line between the ends, as `bend` did: the whole path swings when
one box moves round the other. Each point its own property in a room: a new kind of value in the
protocol for the rare case of two people editing one connector in the same second. Converting an
old `bend` to `via` when a board is read: a browser's copy of a room board would then differ from
the server's, and a later edit would not clear the old `bend` there.

**Consequences.** A connector bends as often as needed, and moving one box changes only the part
of the line near it. Two people editing points of the same connector at once keep only the last
edit. Malzeit 0.3.0 refuses format 6 files (ADR-6HRH9KN6). Elbows can get segment handles later
with the same kind of offsets (issue #119). This amends ADR-6HRP3AY2, whose connector object and
optional properties stay.
