# Design

## Context

Rectangles and ellipses are `BoxObject`s today, `{id, type: "rect" | "ellipse", x, y, w, h,
color, width}` (`web/src/engine/types.ts`), drawn with an outline only. Three facts constrain
the change:

- `type` cannot change after an object exists. A `set` patch never touches `id` or `type`
  (`FIXED` in `web/src/engine/patch.ts`), and the server keeps the same rule
  (`FIXED = ("id", "type")` in `server/malzeit_server/rooms.py`). Switching a rectangle to a
  diamond in place, with its connections, undo history and room merging intact, is therefore
  not possible while the kind is the type.
- Files have two versions (`web/src/engine/format.ts`): 1 for a board without images, which
  malzeit 0.1.0 reads, and 2 with images. A reader refuses any version above the one it knows
  as "newer". The clipboard payload is the same data (`clipboard.ts` calls `boardData`).
- Note text is laid out by `wrapText` and `fitNote` in `web/src/engine/note.ts`: wrapped at
  spaces, shrunk until it fits. Notes are written through the overlay field in
  `web/src/engine/tools/field.ts`.

See proposal.md for why, and the delta specs for what the user sees.

## Goals / Non-Goals

**Goals:**

- One object type for all shapes, so a shape's kind is an ordinary property.
- Boards that use nothing new open in malzeit 0.1.0 and 0.2.0 as before.
- One text layout for notes and shapes.
- Hit testing, connectors and SVG export work from one description of each kind's outline.

**Non-Goals:**

- No colour picker for arbitrary fills on the page; the data takes any RGBA, the page offers
  seven choices.
- No dashed or dotted lines and arrows; connectors are a later change.
- No text formatting (bold, alignment, lists) and no text on lines.
- No change to how recognition decides what a stroke is.
- No server change.

## Decisions

### One `shape` type with a kind

A shape is

```ts
interface ShapeObject {
  id: string; type: "shape";
  shape: "rect" | "ellipse" | "diamond" | "roundrect" | "cylinder" | "cloud";
  x: number; y: number; w: number; h: number;
  color: string; width: number;
  fill?: string;                              // "#rrggbb" or "#rrggbbaa"; none when absent
  outline?: "dashed" | "dotted";              // solid when absent
  text?: string;                              // none when absent or empty
  textSize?: 16 | 36;                         // 24 when absent
  fit?: "grow" | "overflow";                  // shrink when absent
}
```

`BoxObject` with `rect` and `ellipse` goes away in memory. Defaults are left out of the object,
so a plain rectangle carries no more than it did, and a patch with `null` returns a property to
its default (`withProps` in `patch.ts` deletes properties set to `null`). Changing the kind is a
`set` of `shape`. Kind, fill, outline, text, text size and fit are separate properties, so two
people changing the fill and the text of one shape both keep their change (ADR-6HM0645P).

Alternatives: keep `rect` and `ellipse` and add one type per new kind, with a kind change done
as delete plus create. That breaks undo per person (the other person's undo would bring back
the deleted object), loses the stuck ends unless they are rebound by hand, and spreads every
`switch` on type across six cases. Making `type` changeable in patches would touch the server's
rule and every reader that assumes a fixed type.

### Old objects on the way in

`readBoard` turns `rect` and `ellipse` into `shape` objects of that kind. Files and the
clipboard both pass through it. Ops from a room also pass a small normaliser before they reach
the board, so a tab still running the old build after an upgrade cannot put a `rect` into the
board of a tab running the new one. The server needs no change: it checks only that an object
has a valid id and a type that is a string.

### Files in the oldest format that holds the board

A new format version 3 holds `shape` objects. The writer picks the lowest version that holds
the board: if every shape is a plain rectangle or ellipse (no fill, solid outline, no text) it
writes them as `rect` and `ellipse` and uses version 1, or version 2 when there are images.
Otherwise it writes version 3 with `shape` objects. Version 3 still carries the images table of
version 2. The same goes for the clipboard, so a plain rectangle copied here still pastes into
a 0.2.0 tab.

A record amends ADR-6HK9Y5RS with the shape model and this rule.

Alternative: always write version 3. Simpler, but every board saved after the upgrade would no
longer open in the copies of 0.2.0 colleagues still run, also boards with nothing new on them.

### One outline per kind

`web/src/engine/shapes.ts` (new) describes each kind once for a box:

- `shapePath(kind, box, ctx)` draws the outline on a canvas with real curves;
- `shapeOutline(kind, box)` gives a closed polygon (curves cut into short segments), used for
  hit testing (distance to the polygon for outlines, point in polygon for filled shapes),
  connectors (on or inside) and the selection by box and lasso;
- `shapeSvg(kind, box)` gives an SVG path with the same curves;
- `textArea(kind, box)` gives the rectangle text is laid out in.

The geometry of each kind, all filling the box:

| Kind | Outline | Text area |
|---|---|---|
| rect | the box | the box |
| roundrect | corner radius min(w, h) / 6, at most 24 | the box |
| ellipse | touches the four sides | the inscribed rectangle, w and h divided by √2 |
| diamond | corners at the middles of the sides | the middle half, w / 2 by h / 2 |
| cylinder | top and bottom ellipses with a vertical radius of min(w, h) / 6; the bottom one shows its front half, the top one in full | below the top ellipse, above the bottom one |
| cloud | half circles on points spaced evenly along an inner ellipse, between 8 and 12 of them, more for a longer box | the inscribed rectangle of that inner ellipse |

Each text area is shrunk by a margin of 8 units. The cloud has no randomness, so every browser
and every export draws the same cloud.

### Fill, outline style and drawing order

A shape draws its fill, then its outline, then its text. Dashes are `[4w, 3w]` and dots
`[0, 2w]` with round caps, where `w` is the width, so they scale with it. The outline of a
cylinder's front half of the top ellipse is drawn over the fill, so a filled cylinder still
reads as a cylinder.

### Text layout shared with notes

`wrapText` and `fitNote` move from `note.ts` into `web/src/engine/textLayout.ts` as
`layoutText(text, area, size, fit, measure)`, which returns the lines, the size they are drawn
in and the height they need. Notes call it with their area, a start size of 32 and shrink, so
they lay out as now; the existing note tests stay as they are and check that. Shapes call it
with `textArea` and their text size and fit. The text is drawn in the shape's `color`.

### Grow

When the text of a growing shape is written, or its kind or width changes, the client that made
the change computes the height the text needs, through the kind's text area, and sends the new
`h` in the same patch as the text. A resize by the user is held at that height. Clients that
receive the patch take the height as it comes and do not recompute it, so two browsers never
send heights back and forth. A shape only grows; deleting text does not shrink it.

### Writing

A double-click on a shape, or Enter with one shape selected, opens the overlay field of
`tools/field.ts` over the shape's text area, at the drawn text size. Closing it writes the text
as one patch (with `h` for a growing shape), one step in the undo history. Text of only spaces
and line breaks is stored as no text.

### Hit testing

A shape with a fill is hit inside its outline polygon and within 6 screen pixels of it, as a
note is. A shape without a fill is hit only near its outline, as now, for the eraser and for a
click with Select. A double-click is the exception: it opens a shape when the pointer is inside
it, filled or not, so an outlined box can be labelled without aiming at its line.

### Style

`Style` in `style.ts` gains `fill` (`null` for none), `outline` and `shapeKind`.
`refilled`, `reoutlined` and `reshaped` sit next to `recoloured` and `rewidened`, and the
engine applies them to the selection as one undo step. The text size and fit of selected shapes
are set the same way; they are not part of the style for new shapes, which start at 24 and
shrink.

The page's fills are white `#ffffff`, light grey `#f1f3f5`, light red `#ffe3e3`, light blue
`#d0ebff`, light green `#d3f9d8` and light orange `#ffe8cc`, the lightest shades of the line
colours' palette, so that black and coloured outlines and text stay readable on them.

### Toolbar and panels

`R` and `O` both pick the shape tool; `O` sets the chosen kind to ellipse first. The shape
button in `Toolbar.svelte` shows the chosen kind as a small icon and has an arrow that opens a
small menu of the six kinds below it. The kind and fill in the quick bar are buttons that open
the same kind of menu below them, so the bar stays one row; a pick closes the menu, as do Escape
and a click elsewhere. One component, `ChoiceMenu.svelte`, makes all three menus. A popover
beside the selection, as Details opens, was the first idea; a menu is lighter for a single pick
and leaves the selection's popovers to things that stay open. The inspector shows all shape controls in its style section through
`StyleControls.svelte`; `styleChoice.ts` works out which controls apply to a selection and
their common values.

### Recognition and Tidy up

`recognize.ts` and `tidy.ts` make `shape` objects of kind `rect` or `ellipse`, with the stroke's
colour and width and no fill, solid, without text, as they make rectangles and ellipses now.

## Risks / Trade-offs

- [Text measured differently in two browsers, through different fonts] → A growing shape's
  height comes from the browser that wrote the text. On another machine the text may be a little
  taller or shorter than the shape. Shrink, the default, is laid out by each browser for itself
  and always fits.
- [Overflowing text outside the export crop] → The crop is the box of the objects as the
  selection shows it, so lines that run far out of a shape can be cut at the edge of the export,
  beyond the 24 unit margin. If this bothers in use, the crop can take the text's box into
  account later without changing the format.
- [A stale tab after an upgrade] → Rooms live in memory, so an upgrade restarts them. A tab
  still running the old build after the restart cannot draw the `shape` objects of others;
  reloading the page fixes it. The normaliser covers the other
  direction.
- [Boards saved in version 3 do not open in 0.2.0] → Only boards that use something new; the
  message says a newer malzeit wrote the file. The release text says so.

## Migration Plan

Nothing to migrate: old files are read as before and turned into `shape` objects in memory.
Rolling back to 0.2.0 leaves version 3 files unopenable there and nothing else.
