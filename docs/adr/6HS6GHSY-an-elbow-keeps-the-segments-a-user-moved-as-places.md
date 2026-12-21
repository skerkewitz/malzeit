# ADR-6HS6GHSY: An elbow keeps the segments a user moved as places relative to its ends

**Context.** An elbow has at most three segments, computed from its ends and the sides they leave
by, and one `bend` for the middle one (ADR-6HRP3AY2). It cannot go round something in its way
(issue #119). ADR-6HRZN130 gave straight and curved connectors control points relative to the
ends and left elbows for later. An elbow has to stay horizontal and vertical when a box at its end
moves, and what follows from other objects is derived on every board, never sent (ADR-6HRMMRE9).

**Decision.** An elbow has an optional property `legs`: its inner segments from start to end,
each `{ axis, t, d }`. A leg runs across its axis and lies on it at
`start + t · (end − start) + d`, with `0 <= t <= 1`; the axes take turns. The corners, the first and
the last segment are derived: a free end meets its leg directly, a stuck end leaves its target on
its own side, with a stub first where that side does not face the leg. With two legs or more, a
leg beside a stuck end stays at least 12 units clear of the target. An elbow without `legs` is
computed as before, and moving its middle segment still sets `bend`; moving its first or last
segment writes `legs` and removes `bend`. After a drag, legs that change nothing about the way
are dropped, so lining two segments up joins them. `legs` is one property in a room, set whole.
Boards are written in format version 7.

**Alternatives.** Corners as points: they go diagonal when a box moves. `via` for elbows too, using
one of its two offsets: a leg would not say which way it runs, and an elbow set at the same moment
as a colleague adds a control point would take that point for a segment. Turning every `bend` into
a leg: a change to old boards that gains nothing. Finding the way round objects by itself: the
line would move whenever anything near it does.

**Consequences.** An elbow goes round a box and keeps doing so when either end moves. A detour
does not follow the thing it goes round, which the connector does not know. Two people reshaping
one elbow at once keep only the last edit. malzeit 0.3.1 refuses files of format 7, and a room with
this version takes no tab of 0.3.1 (ADR-6HRH9KN6, ADR-6HR66APX). Changing the route away from the
elbow drops the legs. This amends ADR-6HRZN130 and ADR-6HRP3AY2.
