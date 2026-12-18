# Design

## Context

The engine draws every object with `drawObject` in `render.ts` on a canvas whose transform
maps board units (ADR-6HKC2RSF). Stroke curves come from `curveSegments`, arrow heads from
`arrowHead`, and a note's wrapped text and font size from `noteLayout`, all measured with the
engine's `measure` (a hidden canvas context in `FONT_FAMILY`, `system-ui, sans-serif`).
`boundsOf` gives the box a selection shows, along the centres of the lines. ADR-6HK9Y5RS
already says image exports are rendered from the objects, and ADR-6HKC2RSF that an SVG has to
be written from them, since the board is not SVG. Downloads go through `download()` in
`ui/files.ts`; the dialog pattern is `ReplaceDialog.svelte`. See proposal.md for why export is
needed.

## Goals / Non-Goals

**Goals:**

- PNG and SVG that look like the board, from the same geometry code the board uses.
- The SVG writer testable in Vitest without a browser.
- The same dialog over `localhost` and over plain HTTP; only Copy image depends on the
  context.

**Non-Goals:**

- Bundling a font so that SVG text looks the same on every machine.
- Embedding the board in the image to open it again (an open question of the vision).
- PDF, a chosen scale, or exporting the visible part of the board.

## Decisions

### An export module in the engine

`web/src/engine/export.ts`, without Svelte (ADR-6HK9Y68F):

```ts
const EXPORT_MARGIN = 24;          // board units on every side
const PNG_SCALE = 2;               // pixels per board unit
const PNG_MAX_SIDE = 8192;         // pixels
type Background = "white" | "transparent";
exportArea(objects, measure): Box | null           // boundsOf widened by the margin
drawPng(objects, measure, background): HTMLCanvasElement
toSvg(objects, measure, ascent, background): string
```

The margin covers half the thickest line (3), an arrow head's line ends, and a note's shadow
(blur 6, offset 2), which lie outside the box along the centres.

`drawPng` makes a canvas of `ceil(area × scale)` with `scale = min(2, 8192 / longer side)`,
fills it white unless the background is transparent, sets the transform to the scale and the
area's corner, and calls `drawObject` for each object, so the PNG is the board's own drawing.
A note's shadow already scales with the transform.

The engine gets one method:

```ts
exportImage(format: "png" | "svg", background: Background): Promise<Blob> | null
```

It finishes an open text or note, takes the selected objects in drawing order or all of them,
and returns null for none. PNG goes through `canvas.toBlob("image/png")`, SVG is a Blob of
type `image/svg+xml`. The dialog reads the number of selected objects from the existing
`EngineState.selection.count`.

Alternative considered: draw the PNG from the SVG (load the SVG into an `Image`, draw it on a
canvas). One renderer less, but the PNG would then depend on the browser's SVG text layout,
and it differs from the board in the same details where the SVG does.

### The SVG writer

`toSvg` writes plain SVG 1.1 that viewers outside the browser read too:

- the root has `width` and `height` in board units and a `viewBox` of the export area;
- a white `rect` covering the area for a white background;
- strokes as one `path` per stroke, from `curveSegments` (`M`, `L`, `Q`), `fill="none"`,
  round caps and joins; a dot as a `circle`; lines as `line`; arrows as a `path` with the
  shaft and the head; rectangles as `rect`, ellipses as `ellipse`;
- texts as one `text` element per line in a group with `font-family` and `font-size` as on
  the board; each `text` has `xml:space="preserve"` and `white-space: pre` so that spaces
  stay (Chromium reads them only on the `text` element, not from the group);
- notes as a `rect` with a `filter` (one `feDropShadow` shared by all notes, `dy` 2,
  `stdDeviation` 3, black at 0.18 opacity, as on the board), and their text as one centred
  `text` element per line from `noteLayout`, inside a `clipPath` of the note.

The canvas places a line by its top (`textBaseline = "top"`); SVG places it by its baseline,
and `dominant-baseline` is not read by every viewer. The writer therefore puts the baseline at
the top of the line plus the distance the canvas leaves between the two, measured in the
browser as `fontBoundingBoxAscent` with the alphabetic baseline minus the same with the top
baseline. `ascent` is passed in as a function, like `measure`, so the unit
tests run in Node with fixed numbers. Numbers are rounded to two decimals, and text is
escaped for XML.

### The dialog and its triggers

`web/src/ui/ExportDialog.svelte` is a native `<dialog>` like `ReplaceDialog`: what is exported
("The whole board" or "The 3 selected objects"), two radio buttons for the background, and
the buttons Cancel, Copy image, Download SVG and Download PNG. `App.svelte` keeps the
background in a variable for the page visit, opens the dialog from the toolbar's new Export
button (after Save) and from Ctrl+Shift+E in its capture-phase `keydown` handler, and does
nothing during a drag or while a dialog is open. An empty board gives a `Notice` instead of
the dialog.

Ctrl+Shift+E has no meaning in Chromium pages and is the export key of other whiteboards.
Ctrl+E focuses the address bar in Chromium and Firefox, so it is not used.

### Keys inside a dialog do not reach the board

The engine listens for keys on `window` and ignores only text fields. With a modal dialog
open, Escape would also clear the selection before the dialog closes, Delete would delete
the selected objects, and a letter would switch the tool. The engine's key, copy, cut and
paste handlers ignore events whose target is inside a `<dialog>`. This also fixes the same
gap in the Replace dialog.

### Downloads and the clipboard

`download(fileName, blob)` in `files.ts` takes a Blob; saving passes its
`application/octet-stream` Blob as before. Image names are `name ?? defaultName(now)` plus
`.png` or `.svg`; exporting does not set `name`, because the board was not saved.

Copy image calls `navigator.clipboard.write([new ClipboardItem({ "image/png": promise })])`
with the promise from `exportImage`, so the call happens inside the click (Safari asks for
that). The button is shown when `window.isSecureContext`, `navigator.clipboard?.write` and
`ClipboardItem` exist. A refused write shows a `Notice`; success shows "Image copied".

Alternative considered: copy the SVG as well. Chat clients, ticket systems and slides take
PNG from the clipboard; SVG on the clipboard is new in browsers and few targets read it.

### No new decision record

The choices here (margin, scale, text as SVG text, Ctrl+Shift+E) are in the spec and can be
changed with it. That images come from the objects is ADR-6HK9Y5RS.

## Risks / Trade-offs

- [SVG text uses the viewer's `system-ui` font, which differs between machines; lines were
  broken with the exporting machine's font, so a wider font makes a text run longer] → note
  texts are clipped to the note; free texts may run a little longer. A bundled font would fix
  it for SVG and the board alike, and would be a decision of its own.
- [Colleagues on plain HTTP cannot copy an image to paste into a chat] → they download the PNG
  and drag it into the chat; the person running malzeit on `localhost` can copy.
- [Firefox may keep Ctrl+Shift+E for its developer tools] → the toolbar button works
  everywhere; the browser tests run in Chromium.
- [`fontBoundingBoxAscent` is missing in old browsers] → fall back to 0.8 × font size.
- [A very large board loses detail in the PNG when it is scaled to 8192 pixels] → SVG has no
  such limit.
