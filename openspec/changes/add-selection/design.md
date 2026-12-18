# Design

## Context

The engine (`web/src/engine/`) keeps the board as an ordered list changed through operations
(`board.ts`: `add`, `remove`, `update` of one object). Every tool changes the board through two
functions of its context: `commit(op)` applies and records an operation, `record(op)` records
one the tool already applied (the eraser and the note tool change the board while the pointer
is down and record once at the end). Tools sit behind one `Tool` interface; the engine handles
panning, the wheel and the keys first. Hit testing (`hit.ts`) knows every object type; text and
note layout need the shared measuring function. See `proposal.md` for why, and the specs of
this change for what.

## Goals / Non-Goals

**Goals:**

- One way to change many objects in one undo step, for moving, resizing, deleting, pasting,
  restyling, and the connector ends that follow.
- Connector ends kept up to date in one place, so no tool can forget them.
- Objects on the clipboard in a form that survives the Windows clipboard history.

**Non-Goals:**

- Rotation, grouping, z-order, alignment, nudging with arrow keys (proposal).
- Routing of connectors around objects: a connector stays a straight line between its ends.
- Performance work: moving and resizing redraw the whole scene per frame, as drawing does.

## Decisions

### Operations: a batch

`update` takes a list, and a new `batch` operation holds several operations:

```ts
type Op =
  | { kind: "add"; items: Placed[] }
  | { kind: "remove"; items: Placed[] }
  | { kind: "update"; items: { before: BoardObject; after: BoardObject }[] }
  | { kind: "batch"; ops: Op[] };
```

A batch applies its operations in order and is inverted by inverting each in reverse order.
Deleting a rectangle with an arrow stuck to it is then one step: `remove` the rectangle and
`update` the arrow to drop its binding. The text and note tools move to the list form of
`update`.

Alternative considered: snapshots of the changed objects per step. It would work for undo, but
operations are what live collaboration will send later (ADR-6HK9Y7A7), so they stay the one
form of change.

### Geometry of selections

Pure functions, unit-tested without a browser:

- `bounds(o, measure)`: the box an object takes up (strokes and lines from their points, arrows
  including the head, boxes as they are, texts from `textBox`, notes as they are).
- `outlinePoints(o, measure)`: points along the object's drawn shape (stroke points, line ends
  and head ends, rectangle corners, 64 points of an ellipse, the corners of a text or note box).
  An object is inside a box or a lasso when all of these points are. Lasso tests use even-odd
  point-in-polygon on the loop closed from its end to its start.
- `transform(o, t)`: applies `t = { sx, sy, tx, ty }` (scale about the origin, then translate)
  to an object. Positions and box sizes scale; line widths do not; a text's size scales by `sx`,
  which equals `sy` whenever a text is in a resized selection (spec: "Text keeps its
  proportions").

### Selection in the engine

The engine keeps the selected ids in a `Set` next to the board, draws the selection on the
live layer after the tool's preview, and reports `selection: { count, onlyNotes }` in its state,
so the toolbar knows which colours to show. After undo and redo, ids that are no longer on the
board are dropped. Switching to a tool other than Select or Lasso clears it. The `?test` hook
gets `selection()`.

The selection is drawn in screen units regardless of zoom: a 1 pixel dashed blue frame around
each selected object (its bounds, 4 pixels out), one frame around the whole selection with
8-pixel square handles at the corners, or a round handle on each end of a single line or
arrow. These sizes, and the 6-pixel reach for grabbing a handle, are starting values for the
owner's test.

### The Select and Lasso tools

`tools/select.ts` decides on pointer down what the drag is, in this order:

1. On a handle of the current selection: resize, or move one end of a single line or arrow.
2. On an object (hit as for the eraser, topmost): with Shift, toggle it and do nothing else;
   otherwise select it if it is not selected, then move the selection.
3. On empty space: a box, or a lasso when Alt is held at that moment; without Shift the
   selection is cleared first.

`tools/lasso.ts` is the lasso part on its own: every drag is a loop. Both select on release.
While Alt is held, the Select tool shows the lasso's crosshair cursor (the engine passes Alt
changes as it passes Shift). The engine calls `preventDefault` on Alt's `keydown`, so Firefox
does not show its menu bar when Alt is released.

Moving and resizing change the objects on the board while the pointer moves, from copies of
the objects as they were at the start, and record one `update` batch on release, as the eraser
does. A press and release closer than 3 screen pixels is a click.

Resize: the opposite corner of the selection's bounds is the anchor; the scale per axis is the
pointer's distance from the anchor over the original size. The handles are drawn and grabbed
on the frame, 4 pixels outside the bounds, but the scale goes by the bounds, so the objects'
corner moves exactly as far as the pointer. Shift, or a text in the selection,
uses the larger of the two for both. The scale is clamped so the selection keeps at least 8
screen pixels per side and never turns over.

Double-click: the Select tool listens for the canvas's `dblclick`. On the topmost text or note
under the pointer, also one below a line (a connector's end often lies on a note), it asks the
text or note tool to open that object. The Select tool then forwards `viewChanged` and
`finish` to that tool until its field closes, so the open field behaves as with its own tool
while Select stays active.

### Connectors

Lines and arrows get optional bindings:

```ts
interface Binding { id: string; fx: number; fy: number }   // fractions of the target's bounds
interface LineObject { ...; start?: Binding; end?: Binding }
```

The end's position is still stored in `x1, y1, x2, y2`; the binding says where it belongs
relative to the target's bounds. Fractions survive moving and scaling, including the
non-uniform scaling of a rectangle or note, and a point on a rectangle's side or an ellipse's
outline stays on it (spec: "Resize a connected rectangle"). Targets are rectangles, ellipses,
notes and texts. Lines and strokes are not targets, so bindings never chain.

Alternative considered: ends that point at the target's centre and stop at its outline, as in
some diagram tools. It looks tidier, but the end moves away from where the user put it, which
the spec rules out; it can come later as an option.

`connectors.ts` has one pure function used by the engine:

```ts
followUps(objects, changedIds, measure) -> { before, after }[]
```

After any operation, it finds lines bound to a changed or removed object: for a changed target
it puts the end back at the binding's fraction of the new bounds; for a removed target it drops
the binding and leaves the end where it is. The engine's `commit` and `record` apply these
updates and record them in a batch with the tool's operation, so every way of changing a
target (moving, resizing, editing a text, erasing, deleting, cutting) keeps connectors right
and undoes as one step (spec `undo-history`). Undo and redo need no follow-ups: the batch
already holds the connector's before and after.

Drawing: the shape tool looks for a target under the start and under the pointer (inside it,
or within 6 screen pixels of its outline; topmost), highlights the one under the pointer on the
live layer, and stores the bindings on release. Dragging an end handle does the same.

Unsticking when a line moves without its target: the Select tool drops a binding whose target
is not in the moved selection; it is part of the same `update`.

### Clipboard

The engine listens for the document's `copy`, `cut` and `paste` events. Those events, unlike
`navigator.clipboard`, work without a secure context, so they work when a colleague opens the
board over plain HTTP. Ctrl+C, Ctrl+X and Ctrl+V reach them through the browser, and so does
the Windows clipboard history: Windows+V pastes into the page as a normal `paste` event.
Events whose target is a text field are left to the field (spec: "Paste while writing").

What is written:

- `text/plain`: the texts of copied texts and notes, one per line (spec: "Readable outside
  malzeit").
- `text/html`: the same lines in a `<div>`, whose `data-malzeit` attribute holds the objects
  as JSON, URI-encoded: `{ "malzeit": 1, "objects": [...] }`. The version number is the same
  idea as the `.malzeit` file's later (ADR-6HK9Y5RS).

The objects go into HTML, not into a format of their own, because the Windows clipboard
history keeps the standard formats (text, HTML, images) and drops custom ones. Pasted into
another program, the attribute is not shown.

Paste reads `text/html` first. It accepts only a `data-malzeit` payload whose objects pass a
check of their type and fields (numbers are finite, strings are strings, colours come from the
known lists), gives them new ids, keeps bindings between pasted objects and drops the others,
moves them so the centre of their bounds is at the last pointer position over the canvas (or
the window's middle), adds them in one operation and selects them. Without a payload, plain
text becomes a text object.

### Restyle

`setColor` and `setWidth` with a non-empty selection build one `update` batch for the
selected objects the spec names, commit it, and also set the style for new objects. The
toolbar shows the note colours while the note tool is active or the selection holds only
notes.

### Toolbar

Two buttons before the pen: Select (`V`, an arrow pointer icon) and Lasso (`S`, a loop icon).
`TOOL_KEYS` gets `v` and `s`.

### Tests

Unit tests: batch apply and invert; `bounds`, `outlinePoints` and enclosure for every type;
`transform` for every type (widths kept, text size scaled); `followUps` for a moved target, a
resized target, a removed target and an unbound line; clipboard payload round trip (new ids,
bindings kept inside the copy and dropped outside, a payload that fails the check is ignored).

Browser tests: the scenarios of the four new specs and of the changed ones. Copy and paste use
the real keys where headless Chromium supports them, and otherwise dispatch `ClipboardEvent`s
with a `DataTransfer`, which is also how a paste from the Windows clipboard history arrives.
The real Windows+V path is checked by hand in the owner's test.

## Risks / Trade-offs

- [The Windows clipboard history might keep only the plain text of a copy from the browser, so
  Windows+V would paste texts instead of objects] → The owner tries it on Windows (task in
  group 8). If HTML is lost, the fallback is to put the payload into `text/plain` behind a
  marker line, which costs readability outside malzeit; that would be decided then.
- [Moving and resizing redraw the whole scene on every pointer move] → Fine for sketches of a
  few hundred objects; a cached scene without the moving objects can come later.
- [Pasted HTML comes from outside] → Only the `data-malzeit` attribute is read, parsed as
  JSON, and checked field by field before anything reaches the board; nothing is inserted
  into the page.
- [Bindings use the text box, which depends on the font of the machine] → As for text in
  general; settled when saving and collaboration come.
- [A large change] → The tasks are grouped so that each group is tested on its own; the owner
  tries it at the end.
