# Design

## Context

The engine (`web/src/engine/`) knows one object type, the freehand stroke, and one tool. Input
handling for drawing lives in `engine.ts` as a "draw" gesture; panning (middle button, space)
and wheel zoom are handled there too. The Svelte UI shows the zoom display and, with `?tune`,
a panel with smoothing, minimum distance and width. Rendering is Canvas 2D with a scene and a
live layer (ADR-6HKC2RSF). See `proposal.md` for why the tools come next.

## Goals / Non-Goals

**Goals:**

- A board model with several object types that the `.malzeit` file format and live
  collaboration can later build on (ADR-6HK9Y5RS, ADR-6HK9Y7A7).
- Changes to the board as data (operations), so that undo, and later sync, work on one thing.
- Tools as small units behind one interface, so the engine does not grow a branch per tool.
- Browser tests in the repository for what needs a browser, instead of a script outside it.

**Non-Goals:**

- Selection, moving, resizing, attached arrow ends.
- Performance work: a full scene redraw per change is still fine.
- Rich text: one font, one size per text, no bold or alignment.

## Decisions

### Board model

```ts
type BoardObject =
  | { id; type: "stroke"; points: number[]; color; width }
  | { id; type: "line" | "arrow"; x1; y1; x2; y2; color; width }
  | { id; type: "rect" | "ellipse"; x; y; w; h; color; width }   // w, h >= 0
  | { id; type: "text"; x; y; text: string; size: number; color };
```

All coordinates in canvas units. Rectangles and ellipses are stored normalised (top left plus
positive size), so hit testing and later resizing need no sign cases. Text keeps its size, not
the width it was chosen with, so changing the width scale later does not change old texts.

### Operations and history

The board is an ordered list (drawing order). Every change is an operation:

```ts
type Op =
  | { kind: "add"; items: { object: BoardObject; index: number }[] }
  | { kind: "remove"; items: { object: BoardObject; index: number }[] }
  | { kind: "update"; before: BoardObject; after: BoardObject };
```

`applyOp` and `invertOp` are pure functions over the list. The history keeps an undo and a
redo stack of operations; undo applies the inverse, redo the operation again, and a new
operation clears the redo stack. Removed objects keep their index, so undo puts them back in
the same drawing order. One eraser drag collects its removals into one `remove` operation when
the button is released; while dragging, the removed objects disappear at once.

Operations are also the obvious shape for the messages of live collaboration later
(ADR-6HK9Y7A7). That decision is not taken here; when it is, it gets a record.

Alternative considered: snapshots of the whole board per step. Simpler, but memory grows with
board size times steps, and snapshots cannot be sent as small messages later.

### Tools

```ts
interface Tool {
  cursor: string;
  down(p: CanvasPoint, e: PointerEvent): void;
  move(p: CanvasPoint, e: PointerEvent): void;
  up(p: CanvasPoint, e: PointerEvent): void;
  preview(ctx: CanvasRenderingContext2D): void;   // drawn on the live layer
  shiftChanged?(): void;                          // redraw the preview when Shift changes
}
```

The engine keeps panning (middle button, space) and the wheel in front of the tools: a pointer
event goes to the active tool only if it does not start or continue a pan. The tools are pen
(today's draw gesture, moved), line, rectangle, ellipse and arrow (one "shape" tool with a
kind), text and eraser. A tool gets the context it needs (current style, view, board, a
`commit(op)` function) when it is created; it never touches the canvases directly except
through `preview`.

Tool keys (`P L R O A T E`) and undo keys are handled in the engine's existing `keydown`
handler, which already ignores text fields, so typing in a text never switches tools. The
engine reports its state to the UI through one subscription:

```ts
onStateChange(listener: (s: { tool; color; width; canUndo; canRedo }) => void)
```

with `setTool`, `setColor`, `setWidth`, `undo` and `redo` on the `Engine` interface. The
colour and width lists live in the engine (`style.ts`), because the spec fixes their values;
the toolbar renders from them.

### Shapes

- Shift: a pure `constrainLine(dx, dy)` keeps the length and snaps the angle to the nearest
  multiple of 45°; `constrainBox(dx, dy)` makes both sides the larger absolute value, keeping
  the signs. The shape tool reads `e.shiftKey` on every move and redraws the preview when Shift
  is pressed or released without a move.
- A drag shorter than 3 screen pixels (`3 / zoom` canvas units) adds nothing.
- Ellipses are drawn with `ctx.ellipse`. Arrow heads are two lines from the end point, 30°
  to each side of the shaft, `8 + 3 * width` canvas units long, so they stay in proportion
  across the three widths.

### Hit testing

Pure functions in `hit.ts`: the distance from a point to a segment, to a polyline (strokes;
the smoothed curve stays within a fraction of a pixel of its point polyline), to a rectangle's
four sides, to an ellipse (approximated by 64 segments), to a line, to an arrow (shaft and
head). An object is hit when that distance is at most `width / 2 + 6 / zoom`. Text is hit
inside its box widened by `6 / zoom`. Text boxes come from `measureText` on one shared
offscreen context, passed in as a function so the tests need no canvas.

The eraser tests the segment from the previous pointer position to the current one in steps
no longer than the tolerance, so a fast flick does not jump over a thin line.

### Text

Text is drawn with `${size}px system-ui, sans-serif`, `textBaseline = "top"`, line height
`1.25 * size`, one `fillText` per line. Writing uses a `<textarea>` that the engine creates
and places over the canvas at the text's screen position, with the same font scaled by the
zoom, no border, padding or background, and a size that grows with its content. While a text
is open, the object is not drawn in the scene, so it does not show twice. The engine moves and
scales the field when the view changes. The wheel listener moves from the live canvas to the
container, so zooming also works with the pointer over the field.

Finishing: Escape, or a pointer down on the canvas outside the field. A new text that is empty
or white space adds nothing; an existing text that is emptied is removed with a `remove`
operation; a changed text becomes an `update` operation. Ctrl+Z inside the field is the
field's own undo.

Using a DOM field inside the engine keeps the engine framework-free (ADR-6HK9Y68F): it is
plain DOM, like the canvases.

### Toolbar

A Svelte component at the top centre: the seven tools with inline SVG icons and a title such
as "Rectangle (R)", then the six colours as swatches, the three widths as dots of growing size,
then undo and redo. It calls the engine API and renders from `onStateChange`. Pointer events on
the toolbar do not reach the canvas because the toolbar is a separate element above it. The
tuning panel keeps smoothing and minimum distance; its width slider is removed, and an old
stored `width` value is ignored when the settings are loaded.

The eraser's cursor is an inline SVG circle with a radius of 6 pixels as a data URL, centred
on the pointer, matching the eraser's reach. Text uses the `text` cursor, the others
`crosshair`.

### Browser tests

The first slice was checked in browsers by a script outside the repository. With six more
capabilities that is too much to repeat by hand, so the browser checks move into the
repository: `@playwright/test` in `web/`, tests in `web/e2e/`, run against the Python server
and the real build with `npm run e2e`. CI installs Chromium for them. They check behaviour by
reading canvas pixels and the board state; a test-only hook on `window` exposes the board's
objects when the page is opened with `?test`, so assertions do not depend on pixels alone.

Alternative considered: keep the script outside the repository. It cannot run in CI, and
nobody else can run it.

### Tests

Unit tests (Vitest): operations and history (apply, invert, undo, redo, redo cleared, eraser
batch, index preserved), hit testing per type, Shift constraints, arrow head geometry, text
line splitting. Browser tests: the scenarios of the six new specs and of the changed stroke
style, plus the old `canvas-navigation` and `freehand-drawing` checks from the first slice's
script.

## Risks / Trade-offs

- [The field and the canvas render text slightly differently, so text can shift by a pixel
  when writing ends] → Same font string, line height and no padding on both; accepted for now.
- [Fonts differ between machines (`system-ui`), so a text's box differs between colleagues
  later] → Accepted until saving and collaboration; then a bundled font may be needed.
- [Single-letter keys could clash with browser or screen-reader shortcuts] → Only without
  modifiers and never in text fields; the toolbar works without keys.
- [Playwright adds a large dev dependency and a browser download to CI] → Development only;
  nothing reaches the release (ADR-6HK9Y1XX). Chromium only in CI.
- [Erasing hides objects before the operation is committed] → The removals are collected and
  committed on release, also on `pointercancel`, so the history always matches the board.
