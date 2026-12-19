# Design

## Context

The engine draws every object on a Canvas 2D context (ADR-6HKC2RSF) and keeps the board's
objects as plain data (ADR-6HK9Y5RS, which already names "Mermaid blocks with their source
text"). Mermaid is to be bundled, never loaded from outside (ADR-6HK9Y204). Notes already show
the pattern of an object that is edited in a field and recorded as one change when the field
closes. Dialogs are native `<dialog>` elements opened with `showModal()`, and the engine
ignores keys from text fields and dialogs. See proposal.md for why diagrams are wanted.

A spike with Mermaid 13.0.0 in Chromium showed:

- `mermaid.render(id, source, { config })` returns an SVG string without a DOM; labels are
  SVG `text`, with no `foreignObject`. Drawn into a canvas as an image, the canvas stays
  readable, so `toBlob` works for the PNG export.
- The SVG has `width="100%"` and a `viewBox`; its drawn size is the `viewBox` size (731 by 186
  for a small flowchart), not what an `Image` reports (300 by 76).
- Each diagram type is a chunk of its own that loads on first use; the entry is 32 KB and all
  chunks together about 3 MB.
- A label with an `http` image and a `click` link caused no request; `securityLevel` has the
  value `stricter`, which allows only relative links, and `imageLabels: false` keeps images
  out of labels.
- A broken source rejects with a message that names the line and column; text that is not a
  diagram rejects with the code `UNSUPPORTED_DIAGRAM`.
- Rendering a small diagram takes 2 to 60 ms after its type's chunk has loaded.

## Goals / Non-Goals

**Goals:**

- Diagrams that behave like every other object: select, move, resize, erase, copy, save,
  export, undo.
- One renderer for the board, the PNG and the SVG export.
- An inspector that later changes can fill with other attributes.

**Non-Goals:**

- Turning a diagram into malzeit shapes, or editing its boxes on the board.
- Styling diagrams individually (colours per diagram, Mermaid's hand-drawn look): later.
- Other attributes in the inspector (colours, widths, position): later changes.
- Syntax highlighting or completion in the editor.

## Decisions

### The object

```ts
interface MermaidObject { id; type: "mermaid"; x; y; w; h; source: string }
```

`x, y, w, h` is the box on the board. The drawing is fitted into the box, keeping its
proportions and centred, so a file written with another Mermaid version that draws a little
differently still fits its box. The format check accepts a string `source` of at most 50 000
characters (Mermaid's own limit) and positive `w` and `h`. The format version stays 1: an
older malzeit refuses such a file with "holds something malzeit cannot draw", which is the
answer it gives for any object type it does not know.

### Mermaid in the engine, loaded on first use

`web/src/engine/mermaid.ts` owns Mermaid. It imports the library with `import("mermaid")` the
first time a diagram is drawn or text is pasted, so the first page load does not grow. The
configuration is fixed:

```ts
{ theme: "base", fontFamily: FONT_FAMILY, securityLevel: "stricter", imageLabels: false,
  themeVariables: { background: "#ffffff", primaryColor: "#ffffff", primaryTextColor: "#1e1e1e",
    primaryBorderColor: "#1e1e1e", lineColor: "#1e1e1e", textColor: "#1e1e1e", ... } }
```

Every diagram type Mermaid 13 offers was drawn once with this configuration and looked at.
Most come out black on white. Types that colour their parts by section (mind maps, timelines,
git graphs, kanban boards, treemaps, radar charts) derive light greys from the white base; pure
white would hide their edges, so the greys stay. Two settings were added: `plotColorArray`, a
ramp of greys, because XY charts drew pale orange bars that were hard to see, and `pie1` to
`pie12`, greys far enough apart that the legend tells the slices apart (all white, it could
not). Sankey, architecture and C4 diagrams keep Mermaid's own colours, which the theme does not
reach; the spec names them.

A `Diagrams` cache maps a source to its state: pending, drawn (the SVG string, its `viewBox`
size, and an `HTMLImageElement` made from the SVG with `width` and `height` set to the
`viewBox` size), or failed (Mermaid's message). Each object also remembers its last drawn
source, so a source with an error still shows the last drawing. When a render finishes, the
cache calls the engine, which redraws, and, for the object being edited, updates its size.
Entries of sources no object uses any more are dropped after an edit session ends.

Drawing a diagram: drawn, the image is drawn into the box; pending, a light grey box; failed
without an earlier drawing, a light grey box with "Mermaid error" in the board's font.

Alternative considered: overlaying Mermaid's SVG as DOM elements over the canvas. Hit
testing, the order of objects, zoom and export would then have two renderers to keep in step,
which is what ADR-6HKC2RSF rejected for SVG in general.

### Editing a source

The engine gets an edit session, as notes have one:

```ts
editSource(id): void          // starts a session; the object as it is now is the "before"
setSource(source): void       // live: replaces the source; redraws when Mermaid has drawn it
endEdit(): void               // records one update { before, after } with connector follow-ups
```

When a new source has been drawn, the object's size becomes the new `viewBox` size times its
scale (`w` divided by the old drawn width), with the top left corner kept; stuck ends follow,
as for a text whose size changes. The update is recorded once, by `endEdit`, so the session is
one undo step (spec "Diagram changes in the history"). The UI waits 300 ms after the last key
before calling `setSource`.

`EngineState` gets `diagram: { id, source, error } | null`, set when exactly one diagram is
selected, so the inspector and the editor show the source and the error without reaching into
the engine.

### Inserting and pasting

`insertDiagram()` renders the starter source, then adds the object at its drawn size, centred
at the pointer or the middle of the board, selects it, switches to Select, and calls the
listeners of `onOpenSourceEditor(id)`. The key `M` goes through the engine's key handler,
which already knows when the user is typing or dragging; the toolbar button calls the same
method. A double-click on a diagram with the Select tool calls the same listeners.

Pasted plain text goes to `mermaid.parse` first. If it parses, it becomes a diagram; otherwise
a text object, as today. "graph paper is cheaper" starts with a diagram keyword but does not
parse, so it stays text. The first paste of text in a visit waits for Mermaid to load.

### Selecting, resizing, connecting, erasing

A diagram is a box like a note: hit inside, bounds are the box, connectors can stick to it,
the eraser removes it from anywhere inside. Resizing a selection with a diagram keeps the
proportions, as a selection with a text already does. Restyling skips diagrams.

### Clipboard and export

`toClipboard` adds a diagram's source to the plain text. In `toSvg`, a diagram becomes
Mermaid's SVG as a nested `<svg>` with `x`, `y`, `width` and `height` of the box and the
drawing's `viewBox`, so its labels stay text; `toSvg` gets a lookup function from object to
SVG string, as it gets `measure`, and stays testable in Node. `exportImage` first waits until
every exported diagram is drawn or failed. Mermaid's ids are hashes of the source and the
configuration, so two different diagrams in one SVG do not share ids.

### The inspector

`web/src/ui/Inspector.svelte` is a column of 280 pixels on the right edge, collapsible to a
strip of 28 pixels. `App.svelte` places the board element, the toolbar and the zoom display
in the space to its left; the engine follows its container's size already and keeps the top
left corner of the view, so collapsing does not move what is on the board. The collapsed state
is kept in `localStorage` under `malzeit.inspector`.

With one diagram selected, it shows a monospaced `textarea` with the source, the error line
and "Open editor". Focus on the textarea starts an edit session, typing calls `setSource`
after the pause, and leaving it ends the session.

### The source editor

`web/src/ui/SourceEditor.svelte` is a native `<dialog>` opened with `showModal()`: the browser
dims the rest of the page, makes it inert and keeps one modal on top, which is the
window-modal behaviour asked for. The dialog has a title bar that moves it with pointer
events, `resize: both`, a monospaced `textarea` that fills it, the error line and a Close
button; Escape closes it. Opening it starts an edit session, closing ends it.

### Two decision records

- Attributes of the selection are edited in an inspector on the right edge of the window, and
  long text in a window-modal editor. This shapes every later attribute (colours, widths,
  diagram styles).
- Mermaid diagrams are drawn by the bundled Mermaid library from their source, as images on
  the canvas, with the strictest security setting; the source is the object, the drawing is a
  cache.

## Risks / Trade-offs

- [Mermaid 13 is a new major version] → it is pinned exactly in `package.json`; the e2e tests
  draw several diagram types, so an update that changes the output shows up there.
- [The board is 280 pixels narrower with the inspector open; at 1200 pixels the toolbar is
  close to the board's width] → the toolbar may wrap to a second row on narrow windows; the
  inspector can be collapsed. Browser tests that draw near the right edge move left.
- [A diagram drawn as an image may be blurry when zoomed in far, if the browser rasterises the
  SVG image once at its own size] → checked while building: Chromium draws the SVG image at
  the target size, and a flowchart at 286% zoom on a screen with two device pixels per CSS
  pixel is as sharp as the board's own lines, so the image does not follow the zoom.
- [The first diagram or paste of a visit waits for Mermaid's chunks to load from the local
  server] → tens of milliseconds on `localhost`; the grey box shows meanwhile.
- [Theme variables differ between diagram types] → each type was looked at once while
  building (see "Mermaid in the engine, loaded on first use"); an update of Mermaid may change them again.
