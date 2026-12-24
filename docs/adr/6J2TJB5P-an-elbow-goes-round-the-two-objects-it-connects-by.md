# ADR-6J2TJB5P: An elbow goes round the two objects it connects, by a rule every board works out alike

**Context.** An elbow without `legs` has one middle segment between the stubs at its ends (ADR-6HRP3AY2). Where the
other end lies behind a stub, the line goes back over it and through the object it has just left. With each side of
one box connected to each side of another in 8 places around it, about 100 of 128 elbows ran through one of the two
(issue #360). How an elbow runs is derived on every board and never sent (ADR-6HRMMRE9), so whatever takes it
round has to come out the same in every browser and in the coding agent's tool (ADR-6J145SFH).

**Decision.** Where the way with one middle segment, taken up to the outlines, runs through an object the elbow
connects, the elbow gets another way. It leaves each box outwards and turns only on a few lines: 24 units beside each
box, through the ends, and halfway between the boxes. Of the ways that run through neither box, the one with the
fewest turns is taken, of these the shortest, of these the one halfway between the boxes, and else the first in a
fixed order. Boxes closer than 48 units share the room between them, down to 12 units for each. Where even that is
missing, or the boxes overlap, the elbow keeps its old way. An elbow that ran through neither keeps its way
exactly, and so does one with `legs` or a `bend`. The way is not saved. Moving one of its segments writes `legs`.

**Alternatives.** The new rule for every elbow: simpler to say, but it would move elbows nobody complained about. A
property that switches it on: the elbows of today's boards would stay wrong, and a bug fix would need a new format version.
Writing `legs` once a box is in the way: two people moving boxes would write over each other, and the detour would stay when
it is no longer needed. Going round every object on the board: a line would move whenever something near it does. A middle
segment pushed beside the box, without a search: it covers some pairs of sides, and the others need a rule each.

**Consequences.** Boards look different where an elbow ran through its box. While a box is dragged, an elbow changes once from
one way to another at some places, since the rule knows only where the boxes are now. The search is written twice, in
`web/src/engine/elbowWay.ts` and in `agent/malzeit-room/drawn.py`, with shared cases in `testdata/texts/`. Other objects can
still be in the way; the user takes the elbow round those by its segments. This amends ADR-6HS6GHSY, by which an
elbow without `legs` was computed as before.
