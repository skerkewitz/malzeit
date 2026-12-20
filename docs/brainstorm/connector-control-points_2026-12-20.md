# Brainstorm: control points on connectors, and stuck connectors that tear off

Date: 2026-12-20. Starting point: two complaints about the connector released in 0.3.0.

## Problem

1. **Control points.** A connector, with or without heads, has two ends and one bend handle in
   its middle. The data holds a single number, `bend` (`web/src/engine/types.ts`), so a second
   point cannot be added, and a bend cannot be removed: dragging the handle of a straight
   connector turns it into a curve for good, and the only way back is the route picker. A
   flowchart line that runs right, up and right again around a box (three segments, two corners)
   can only be drawn with the elbow route, and only in the one shape the elbow computes.
2. **Tearing off.** When a connector stuck to two shapes is selected and then dragged by a
   slip of the mouse, it moves and both ends stop sticking (`unbindOutside` in
   `web/src/engine/tools/select.ts`; the scenario "Move the arrow alone" in
   `openspec/specs/connectors/spec.md` requires this). The diagram comes apart.

What is wanted is what Miro does: a connector is a path through any number of points the user
places; points are added by dragging the line and removed again; whether the corners are sharp
or smooth is chosen per connector; moving a shape at an end keeps the path sensible; and
dragging a stuck connector never tears it off by accident.

Constraints:

- Rooms: every property of an object is one value and the last one wins, and each person undoes
  only their own changes (ADR-6HM0645P). Anything that follows from other objects, such as where
  a stuck end is, is worked out on every board and never sent (ADR-6HRMMRE9).
- Board content is versioned JSON (ADR-6HK9Y5RS): a new property means a new format version,
  and older files must stay readable.
- ADR-6HRP3AY2 decided that a connector's curve is one bend distance, and rejected a list of
  bend points. The user considers that decision outdated: it cannot draw the connectors of a
  normal flowchart. A new record supersedes it.
- How drawing feels is found with a prototype first, then specified (CLAUDE.md).

## Who is affected

- **The person drawing a flowchart in a call.** Needs three or more segments and wants to place
  the corners; today gets one bend or the fixed elbow shape.
- **A colleague in the same room.** Clicks an arrow to point at it or change its head, slips,
  and tears it off. The owner cannot undo that change, because only the colleague can undo
  their own changes. "Just press Ctrl+Z" does not help in a mixed room.
- **People who know Miro or FigJam.** Expect handles on the segments, double-click to remove a
  point, and stuck connectors that do not detach when their body is dragged.
- **Someone who uses a free arrow as a pointer ("look here").** Moves it around a lot; for a
  connector with no stuck end, dragging it must keep moving it as a whole.
- **Someone who rearranges boxes.** Moves shapes and expects the lines to stay tidy without
  fixing every point by hand.

## How Miro and Figma do it

- **Miro**: a selected line shows blue dots (the ends) and white dots along the path. Dragging a
  white dot bends the line and adds a point; double-clicking a white dot removes the extra bends
  ([Miro help: Connection lines](https://help.miro.com/hc/en-us/articles/360017730733-Connection-lines),
  read through search results only, the page refuses automated fetches). Straight, curved and
  elbowed lines all take points. The sources do not say what dragging the body of a line stuck
  at both ends does.
- **FigJam**: bent and curved connectors are reshaped by dragging the handle of a segment;
  dragging the first or last segment adds one. To move a whole connector, its ends have to be
  detached first
  ([FigJam help](https://help.figma.com/hc/en-us/articles/1500004414542-Create-diagrams-and-flows-with-connectors-in-FigJam)).
- **Figma Design** has no connectors; its lines are plain vector paths.

## Before the ideas: how a connector follows its shapes today

A connector stores its two end coordinates, its bindings (which object each end sticks to, and
where on it) and `bend`. When a shape moves, every browser works out the new end position from
the binding itself (`web/src/engine/connectors.ts`); nothing about the connector is sent. `bend`
is a distance off the straight line between the two ends, so the bend moves with that line when
an end moves. The elbow route is not stored as points either: `elbow()` in
`web/src/engine/connectorPath.ts` computes its segments from the ends, the side of the shape each
end leaves from, and `bend` as the offset of the middle segment. That is why an elbow stays
horizontal and vertical when a box moves.

Any idea for control points has to say what a stored point does when an end moves.

## Decided before the ideas

- **Sharp or smooth is chosen per connector, as in Miro**, not per point.
- **The elbow route stays as it is for now**: computed horizontal and vertical segments with one
  handle that slides the middle segment. Three options were weighed: (A) keep elbow and give it
  Miro-style segment handles that can add segments, a few days of work, with a second editing
  model next to points; (B) keep elbow unchanged and give points only to straight and curved
  connectors; (C) drop elbow and draw a polyline with sharp corners, snapped to horizontal and
  vertical later by the grid. C was rejected because grid snapping only helps when a point is
  placed: when a box moves later, the corners stay and the segments next to it go diagonal, and
  only re-routing keeps them straight. B was chosen; A stays possible later, provided the way
  points are stored leaves room for elbow segments.

## Ideas

### Storing control points (a)

**A1: points fixed on the canvas.** A point stays exactly where it was put.
*How it works:* the connector gets a list of points in canvas coordinates. Moving the connector
moves them; moving a shape at an end moves only that end, so the segment next to it swings.
*Why it is good:* a route laid out around something stays where it was laid out.

**A2: points relative to the line between the ends.** Each point is stored as "a share along
the line, a distance off it", which is today's `bend` generalised to many points.
*How it works:* when an end moves, the whole path stretches and rotates with the line between
the ends, as a single bend does today. An existing `bend` becomes one point at the middle.
*Why it is good:* the rule malzeit already has, no odd kinks after a move, and old files convert
exactly.

**A3: elastic points.** Each point moves by a share of each end's movement: points near the
start follow the start, points near the end follow the end.
*How it works:* a point is stored as a weight along the path and an offset in canvas axes; a
point at 30% moves by 70% of the start's shift and 30% of the end's. Every browser works it out,
as for stuck ends, so nothing is sent.
*Why it is good:* moving one box bends only the part of the line near it; a detour in the middle
stays roughly where it was.

**A4: each point its own property in a room.** Points get IDs and each is one value in a room,
instead of one list set whole.
*How it works:* two people dragging different points of the same connector at once both keep
their change; adding and removing points work like adding and removing objects.
*Why it is good:* collaboration as robust as everywhere else on the board.

**A5: at most two points.** Changes the requirement: two fixed slots, three segments at most.
*How it works:* two optional points instead of a list, each with a handle once the connector is
bent.
*Why it is good:* simpler handles and storage, and it covers the screenshot case.

**A6 (wild): automatic routing around objects.** No points; the connector finds its way around
the shapes in its path, and the user only nudges it.
*How it works:* path finding around the boxes of the objects on the board whenever something
moves.
*Why it is good:* no fiddling, and diagrams stay clean however they are rearranged.

### Gestures

**G1: Miro style.** A small handle in the middle of each segment; dragging it makes a new point.
Double-clicking a point removes it.
*Why it is good:* visible, so a newcomer finds it, and Miro users know it.

**G2: draw.io and Visio style.** Dragging anywhere on the line makes a point there; dragging a
point until its two segments line up removes it.
*Why it is good:* no extra handles on the line.

**G3: sharp or smooth by the route picker.** Straight means sharp corners, curve means a smooth
line through the points (it passes through each point instead of being pulled towards it).
*Why it is good:* one control, the one that exists already.

### The accidental move (b)

**B1: dragging a stuck connector reshapes it.** Pressing on the line and dragging makes a point
there and moves it; the ends never let go.
*Why it is good:* the mistake cannot happen, and the gesture does something useful.

**B2: dragging a stuck connector does nothing.** Only the handles work; an end is detached by
dragging it.
*Why it is good:* the simplest rule; nothing changes by accident.

**B3: dragging moves the middle, the ends stay.** All points shift by the drag, the ends stay
on their shapes.
*Why it is good:* feels like moving the arrow without breaking the diagram.

**B4: detaching needs a modifier.** A plain drag does B1, B2 or B3; a drag with a modifier key
moves the connector and detaches it, as today.
*Why it is good:* the old behaviour stays for whoever really wants to move an arrow elsewhere.

**B5: re-stick on drop.** Moving a connector detaches it as today, but on drop each end sticks
to whatever object it lands on.
*Why it is good:* small slips land on the same boxes and stick again, and moving an arrow to
another pair of boxes is one gesture.

**B6: do nothing, use undo.**
*Why it is good:* no new rule and no code.

## Ratings

A finding that matters for the old record: the race ADR-6HRP3AY2 feared only happens when a
browser rewrites stored points as a shape moves. A1 never moves points with a shape; A2 and A3
store them relative to the ends, so each browser works out where they are and nothing is sent.
None of the three has that race.

### Storing control points

| Idea | Realistic? | Cost | Fragility | Fully solves it? | Works for others? | New problems | Reversible? | Fits the plans? |
|---|---|---|---|---|---|---|---|---|
| A1 fixed on canvas | Yes, the simplest model. | About a day for storage. | A box moved far makes the path double back past old points. | Points yes; behaviour after moves poorly. | Good for a route laid out with care; a colleague who rearranges boxes gets tangled lines. | Lines need tidying after bigger moves. | New format version, replaceable later. | Grid snapping helps place points. |
| A2 relative to the line between the ends | Yes, generalises `bend`. | One to two days. | When one box moves round the other, the path rotates and a detour can swing into an obstacle. | Yes for sketches. | Predictable for quick rearranging in a call. | Rotation surprises now and then. | Old `bend` converts to one point. | The obvious successor of today's model; elbow segments could use the same offsets later. |
| A3 elastic | Yes, a weight and an offset per point, worked out like A2. | One to two days. | A horizontal middle segment tilts when one end moves up or down (as in A2). | Yes for sketches. | Moving one box disturbs only the part near it. | Long moves stretch the near part a lot. | Same as A2. | Fits; behaves more like Miro feels (not verified in Miro). |
| A4 one room property per point | Yes, but a new kind of value in the protocol. | Several days; not checked whether the server merges anything below whole properties today. | Concurrent inserts need a stable order; delete against move needs "deletion wins". | Only the rare case of two people editing the same connector in the same second. | Hardly matters for small teams. | Complexity in session, server and format. | Hard: protocol and format. | Consistent with ADR-6HM0645P, but more than the users need. |
| A5 at most two points | Yes. | About a day. | Fixed slots are awkward to grow into a list. | The screenshot yes; a detour around a box (four points) no. | Miro users hit an arbitrary ceiling. | A second format change once the limit hurts. | Another format change. | Saves little over A2 or A3. |
| A6 automatic routing | Hardly: path finding on every move in every browser of a room. | Weeks. | Odd routes on dense boards; speed on large ones. | A different problem. | Diagrammers yes; sketchers fight the router. | Unpredictable lines. | A big feature to remove. | Against "drawing first, never boxed in". |

### Gestures

| Idea | Realistic? | Cost | Fragility | Fully solves it? | Works for others? | New problems | Reversible? | Fits the plans? |
|---|---|---|---|---|---|---|---|---|
| G1 segment handles, double-click removes | Yes. | About a day. | Short connectors get crowded handles; hide them below a length. | Yes, add and remove. | Newcomers find it; Miro users know it. | Double-click on the line may be wanted for labels later; Miro separates them: double-click on a point removes it, on the line adds text. | Easy. | Fits. |
| G2 drag anywhere, straighten to remove | Yes. | About a day. | Removing needs a tolerance for "straight"; fiddly with a mouse. | Adding yes, removing hidden. | Experts yes; nobody finds the removal. | Overlaps with (b). | Easy. | Fits. |
| G3 sharp or smooth by route picker | Yes, as in Miro. | One to two days: a smooth line through several points needs cubic curves in hit testing, the cut-off at the outline, export. | The "end drawn up to the outline" logic must handle the new curve. | Yes. | Clear: one picker, three routes. | None. | Easy. | Fits; curved shape sides could use the same curves later. |

### The accidental move

| Idea | Realistic? | Cost | Fragility | Fully solves it? | Works for others? | New problems | Reversible? | Fits the plans? |
|---|---|---|---|---|---|---|---|---|
| B1 body drag makes a point | Yes, once (a) exists. | Small after (a). | An elbow has no points; its body drag needs its own rule (slide the middle segment). | Yes. | What Miro and FigJam users expect; moving a stuck arrow elsewhere means detaching its ends first. | A slip now adds a point: milder, visible, removed by double-click or undo. | Easy. | Needs (a). |
| B2 body drag does nothing | Yes. | Hours. | None. | Yes. | Clear, but grabbing a line and nothing happening feels broken. | People cannot tell why it will not move. | Easy. | Fits; wastes the gesture. |
| B3 move the middle, ends stay | Yes. | About a day. | Unclear for a connector without points: then it is B1 in disguise. | Yes. | A rule to learn. | Hard to explain next to B1. | Easy. | Adds little. |
| B4 modifier to detach and move | Yes; Alt on an object is free in the select tool. | Hours. | Alt and drag moves windows on several Linux desktops; Ctrl or Cmd is safer. | An addition, not a fix. | Power users only. | One more thing to remember. | Easy. | Fits as an escape hatch. |
| B5 re-stick on drop | Yes. | About a day. | Dropping across other objects sticks to the wrong ones. | Small slips yes, big ones no. | A free pointer arrow dropped on a box sticks unexpectedly. | The place an end sticks to shifts with every slip. | Easy. | Fits. |
| B6 undo | Yes. | None. | None. | No: in a room only the colleague who slipped can undo it (ADR-6HM0645P). | Bad for a mixed room. | None. | None. | Leaves the complaint open. |

A connector stuck at one end only: if a body drag moved it, the stuck end would detach, which is
the same mistake again. With B1 it simply gets a point, so any stuck end means a body drag
reshapes.

## Recommendation

- **Storage: A3**, elastic points stored as a weight along the path and an offset, worked out on
  every board from the ends, so nothing extra is sent when a box moves. A3 over A2 because moving
  one box disturbs only the part of the line near it. It is close: A2 and A3 store nearly the
  same data and differ only in whether the offset turns with the line between the ends, so the
  prototype can switch between them and decide.
- **Gestures: G1 and G3.** A handle in the middle of each segment adds a point, double-click on a
  point removes it, the route picker chooses sharp (straight) or smooth (curve).
- **Rooms: the point list is one property, the last edit wins.** A4 costs days for a case that
  hardly happens in a small team's call.
- **The accidental move: B1.** A connector with any stuck end gets a point where its body is
  dragged; on an elbow the drag slides the middle segment. A connector with no stuck end still
  moves as a whole. Ends are detached only by dragging them; B4 waits until someone asks for it.

Trade-off accepted: moving a stuck arrow to another pair of boxes takes dragging both ends one
after the other. That suits Miro and FigJam users and colleagues in a room, and is slower for the
occasional "move this arrow over there".

What follows: a new decision record that supersedes ADR-6HRP3AY2 (a connector holds a list of
points stored relative to its ends); a new format version that reads an old `bend` as one point;
changes to the specs `connectors`, `move-and-resize` and `selection`, with the scenario "Move the
arrow alone" turned round; all of it one OpenSpec change after the prototype.

## Decision

The user accepted the recommendation and ended the session with:

- sharp or smooth per connector, as in Miro;
- the elbow route unchanged for now; segment handles for elbows are a later step;
- control points and the reshaping drag planned for milestone 0.3.1, with GitHub issues for both.

## Open questions

- A3 or A2: decided by the prototype, by moving boxes around a connector with two or three points.
- Connector labels, as in Miro, are not planned yet. If they come, double-click on the line should
  add text and double-click on a point remove it; settle that before G1 is specified.
- The smallest connector length at which segment handles are still shown: found in the prototype.
- How a point list is drawn smoothly through its points (which curve), and how the outline
  cut-off at a stuck end works on it: a design question for the OpenSpec change.
