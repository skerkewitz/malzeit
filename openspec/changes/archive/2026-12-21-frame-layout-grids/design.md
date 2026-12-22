# Design

## Context

A frame stores its grid as an optional number, `grid` (`FrameObject` in `web/src/engine/types.ts`,
checked in `objects/frame.ts`). `commands.ts` `reframe` sets or deletes it. In `engine.ts`,
`frameGrid` and `gridFor` turn it into `GridLines` (step and origin) for `SnapTargets.grid(x, y)`.
`snap.ts` rounds every edge to that one square grid, and objects within reach win. `drawGrid`
draws the lines in one fixed grey. In the UI, `Bar.svelte` has a `ChoiceMenu` with the sizes
(`gridSizes.ts`), and `FrameFields.svelte` has a `<select>` in the inspector. The file format is
version 10 (`format.ts`), and every board is written in the newest version (ADR-6HRH9KN6).

## Goals / Non-Goals

**Goals:**
- One description of a layout grid and one function that computes its bands. Drawing, snapping
  and the tests all use it, so the numbers in the spec scenarios are tested once, without a
  browser.
- One editor component for the list, used by both the popover and the inspector.

**Non-Goals:**
- Constraints, grid styles, other square sizes (see proposal).
- Any change to the board's own grid, which stays one entry with `on` and `step`.

## Decisions

### A frame holds `grids`, a list of plain values

```ts
type GridColor = /* one of the six line colours of drawing-style */ string;
interface GridLook { color: GridColor; opacity: number /* 0..1 */; hidden?: true }
type LayoutGrid =
  | ({ kind: "squares"; step: 10 | 20 | 40 } & GridLook)
  | ({ kind: "columns" | "rows"; count: number; align: "stretch" | "start" | "center" | "end";
       gutter: number; margin: number; size: number; offset: number } & GridLook);
```

`FrameObject.grid?: number` becomes `grids?: LayoutGrid[]`, and leaving it out means an empty
list. Columns and rows keep all their values, the ones their alignment does not use included, so
going from Stretch to Left and back loses nothing (Figma works the same way). `start` and `end`
are left/top and right/bottom, so columns and rows share one type and one function.

The check in `objects/frame.ts` refuses a list longer than 20 grids, an unknown kind or colour,
and values outside the ranges in the spec. The editor offers no Add grid at 20.

Alternative: keep `grid` and add a separate list for columns and rows. Rejected because it gives
two places that both mean "the frame's grid", and it puts a precedence rule between them into the
spec.

### The list is one property of the frame

A change to any grid replaces the whole `grids` value through `setFrame(ids, { grids })`. So it
goes through the existing update op, undo and room code without any change there: the last
value wins and each person undoes their own changes (ADR-6HM0645P).

Trade-off: if two people change two different grids of the same frame at the same moment, one
of the two changes is lost. That is rare in a sketch call and is not worth giving every grid an
ID and its own op.

Alternative: each grid as an object of its own with an ID. Rejected because copying, deleting
and frame membership would all have to learn a new kind of entry.

### Format version 11

`FORMAT_VERSION` goes to 11, so that an older malzeit refuses a new file instead of silently
dropping its grids. The frame's own check (`checkedGrids` in `layoutGrid.ts`) turns an old
`grid: n` into `grids: [{ kind: "squares", step: n, color: "#1e1e1e", opacity: 0.1 }]`, whatever
version the object comes with, as old rectangles become shapes in `checkedObject`. So a board
kept in the browser, a clipboard payload and a room's message are all covered by the same code,
not just files that carry a version. A grid of squares takes any side the board's grid takes
(1 to 10000, `isStep`), as the old frame grid did, so that no old file loses its grid; the
editor offers 10, 20 and 40 (`GRID_STEPS`). No new decision record: this follows ADR-6HRH9KN6.

### `layoutGrid.ts`: the bands of a grid

A new engine file, `web/src/engine/layoutGrid.ts`, holds the types, the first values
(`newGrid()`, `withKind(grid, kind)`, used by the UI and the tests), and
`bands(grid, from, length): [start, end][]` for columns and rows along one axis:

- stretch: `size = (length − 2·margin − (count−1)·gutter) / count`, starting at `margin`; no bands
  when `size ≤ 0`
- start: from `offset`; end: from `length − offset − total` where `total = count·size +
  (count−1)·gutter`; center: from `(length − total) / 2`
- each band is cut to `[0, length]`, and bands that end up empty are dropped

Because it is computed from the frame's box each time, "Grids follow the frame" costs nothing.

### Snapping: `SnapTargets.grid` returns the grids at a point

`SnapTargets.grid(x, y)` now returns
`{ squares: GridLines | null; lines: { x: number[]; y: number[] }; reach: number }`. `reach` is
6 screen pixels in canvas units for a frame's columns and rows, so a new note and a loose
connector end, which snap with an object reach of 0, are pulled by columns too. `squares` is the finest
visible grid of squares of the frame there (or the board's grid). `lines` holds the edges of the
visible columns and rows of that frame. For each axis, `snapBox` and `snapCorner` try in this
order:

1. the nearest object line within reach, as today
2. the nearest band edge within reach of either edge of the box, or of the corner
3. rounding to the squares, as today

Frames themselves still get only the board's grid (`gridFor(true)`). The pen does not snap,
as today.

Alternative: treat column edges like squares and always pull an edge to the nearest one.
Rejected because a box would jump across a wide column, and Figma also only pulls within reach.

### Drawing

Wherever the frame's grid is drawn today, the frame's visible grids are drawn in list order,
clipped to the frame's box: squares with `drawGrid` (it gains a colour and an opacity, and the
board's grid keeps its grey `#e9ecef`), columns and rows as filled rectangles, using
`fillStyle` with `globalAlpha = opacity`. Squares still get coarser as you zoom out (`gridStep`).
Bands do not, since a band narrower than a pixel is still a band. Export already leaves the grid
out, and the frame's grids are drawn in the same pass, so they stay out too. A test proves it.

### UI: one `FrameGrids.svelte`, in a popover and in the inspector

`Bar.svelte` replaces the frame grid `ChoiceMenu` with a Grids button that opens a popover.
Rather than copying the image's Details popover, `ImageDetails.svelte` becomes
`DetailsPopover.svelte`, which shows an image's details or a frame's grids (`subjectOf`), so both
share the placement, the grip, pinning (`PinnedDetails.svelte`, `QuickBar.svelte`) and the look.
The popover and `FrameFields.svelte` both render `FrameGrids.svelte`, which works on
`EngineState.frame.grids`. Each row has:

- a kind select (Squares, Columns, Rows)
- an eye button to hide or show the grid
- the six colour swatches and an opacity field in %
- a remove button

The fields below depend on the kind and the alignment. A number field applies when it changes
(Enter or leaving it), so one edit is one undo step; a number out of range is brought into it,
and an empty field shows the value again. `gridSizes.ts` keeps only the board's menu.

`EngineState.frame` becomes `{ id, name, grids }`.

## Risks / Trade-offs

- [A wide popover in the quick bar covers the board] → It opens beside the selection, like
  Details does, and can be moved and pinned. Each grid's fields stay on two lines.
- [Many bands at a far zoom-out cost drawing time] → At most 20 grids × 100 bands per frame,
  only for frames in view, and clipped. The benchmark (`e2e/benchmark.spec.ts`) gets no frames
  with grids, and a run before the pull request shows whether that is a mistake.
- [Old browsers in a room with a new server] → A room's pages load from the same server, so
  they share one build. The board kept in the browser goes through the same step up from
  version 10.
- [Black at 10% is slightly different from today's grey `#e9ecef`] → Old frame grids look a
  little different after the upgrade. This is accepted, because the grey is not one of the six
  colours.

## Migration Plan

The step up from version 10 runs whenever a board is read: from a file, from the browser's
copy, from a clipboard payload, or from a room's snapshot. Nothing on the server changes. There
is no going back: an older malzeit says that a newer one wrote the file (ADR-6HRH9KN6).
