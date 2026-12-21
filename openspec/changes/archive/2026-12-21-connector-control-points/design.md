# Design

## Context

A connector holds its two ends, their bindings and `bend` (ADR-6HRP3AY2). Every way it is drawn,
hit, bounded, cut at a target's outline and exported goes through one flattened polyline that
`connectorGeometry` in `web/src/engine/connectorPath.ts` derives on every board
(ADR-6HRMMRE9). The Select tool has one bend handle per connector and detaches every end whose
target is not selected when a selection is moved (`unbindOutside` in `tools/select.ts`). See
proposal.md for why this changes; the brainstorm holds the ideas and their ratings.

## Goals / Non-Goals

**Goals:** control points that need nothing sent when a box moves; old files and rooms keep
working; the gestures of the proposal.

**Non-Goals:** control points or segment handles on elbows (issue #119); a modifier key that
moves and detaches a stuck connector; labels on connectors; points as separate properties in a
room (idea A4 of the brainstorm).

## Decisions

### Points stored elastically, in a `via` list

A connector gets an optional property `via`: a list of `{ "t": number, "dx": number, "dy":
number }`, ordered by `t`, each `0 < t < 1`. Point i is at `start + t·(end − start) + (dx, dy)`.
When the start moves by d, a point moves by (1 − t)·d; when the end moves, by t·d. The offset is
in canvas axes (idea A3), not turned with the line between the ends (A2): moving a box sideways
then shifts a detour without rotating it, which matches "only the near part bends". Moving the
whole connector moves both ends and so every point by the same amount; a resize scales the
offsets by the resize's factors, so the result is exactly the scaled shape.

A new point inserted at fraction f of the way along the segment between nodes k and k+1 (the
ends count as nodes with t = 0 and t = 1) gets `t = t_k + f·(t_{k+1} − t_k)`, so the list stays
ordered; a segment's handle is at f = ½. Dragging a point changes only its offset.

The name is `via`, not `points`: a room's messages and the history treat a `points` array as a
stroke's compact points (`storedPatch`, `propsFromRoom`) and as part of an object's geometry
(`GEOMETRY` in `patch.ts`). `via` is one property, set whole; the last edit wins
(ADR-6HM0645P). It is not part of `GEOMETRY`: a move of a free connector changes only its ends,
so a move and a colleague's point edit made at the same time both stay.

Alternatives: points fixed on the canvas (A1) leave lines tangled after a box moves; A2 is one
line of code away (turn the offset with the chord) if the owner prefers it after trying.

### Old `bend` on curves: read in place, cleared on the first edit

A curve that has `bend` and no `via` is drawn as a curve through one point: t = ½, offset `bend`
along the left normal of the line between the ends. This is done where the points are read
(`viaOf`), not by rewriting the object when it is loaded. Rewriting on load would make a
browser's copy differ from the server's copy of a room board that a 0.3.0 browser began; a later
route change would then not send `bend: null`, and a browser joining afterwards would see a
different elbow. Read in place, the object stays as the server has it, and every edit of the
points or the route writes `via` and deletes `bend`, which the diff sends as `bend: null`. `bend`
keeps its meaning for elbows. Format version 6 is needed anyway, because malzeit 0.3.0 drops
`via` silently when it checks an object.

### The smooth line: centripetal Catmull–Rom, flattened

A curve through its nodes (start, points, end) is a centripetal Catmull–Rom spline, with a
mirrored node added before the start and after the end, sampled per segment into the polyline
the rest already uses. Centripetal parameterisation does not loop or overshoot when points are
close together. Hit tests, bounds, the cut at an outline, the heads and the export therefore
need no new curve type. A curve without points is drawn straight.

### Handles and gestures in the Select tool

`connectorPath.ts` gives the positions of the control points and, per segment, the point halfway
along the part of it that is drawn (the first and last segments cut at the targets' outlines),
with that part's length. The tool hides segment handles shorter than 32 screen pixels. Order of
the hit test: ends, control points, segment handles, elbow handle.

New drag kinds: `point` (moving an existing or freshly inserted point; a segment handle inserts
only on the first move, so a click changes nothing) and the reshaping body drag. A press on a
connector turns into a body drag after the click distance, as today; if it is then the only
selected object, has a stuck end and is not an elbow, a point is inserted at the nearest place
on the line to the press and dragged; on an elbow the existing bend drag starts with the press as
grab point; an elbow without a middle segment does nothing. Double-click on a control point
removes it; it is checked before the double-click opens texts and shapes.

### Route changes

`reconnected` keeps `via` between straight and curve, turning an old `bend` into an explicit
point first; drops `via` and `bend` for an elbow; a curve without points gets one at t = ½, a
fifth of the length off the line, as a new curve had before.

### Tidy up and recognition

`arrowFrom`, which turns a line round when its head was drawn at the start, reverses `via` too
(t → 1 − t, order reversed). Recognised lines have no points; strokes with corners are issue
#120, a separate change.

## Risks / Trade-offs

- [Two people edit the points of one connector in the same second; one edit is lost] → accepted
  in the brainstorm; rare in small teams.
- [A long move of one box stretches the near part of a line a lot] → the point can be dragged or
  removed; the same as Miro feels.
- [A slip on a stuck connector now adds a corner] → visible, removed by undo or double-click,
  and in a room the colleague's slip no longer detaches the owner's arrow.
- [Moving a stuck arrow to other boxes needs both ends dragged] → accepted trade-off of the
  brainstorm.

## Migration Plan

Format 6; older files read as above; a room with a 0.3.0 browser is raised to the new version by
the first 0.3.1 browser (server spec, "A newer browser raises the room's version"). Rollback is
a revert; files saved in format 6 then do not open in the reverted build.
