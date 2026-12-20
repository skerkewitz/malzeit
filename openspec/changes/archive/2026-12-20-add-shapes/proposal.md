# Proposal

## Why

Shapes are the biggest gap in the comparison with Miro, FigJam and Excalidraw
(`docs/missing-features.md`): malzeit draws only outlined rectangles and ellipses, without text
inside. Sketches of architectures and flows need decisions as diamonds, databases as cylinders,
services as rounded boxes, and a label inside each. The shapes are the first part of the second
version in `docs/vision.md`, because connectors, grouping and libraries all build on them.

## What Changes

- One shape tool replaces the rectangle and ellipse tools in the toolbar. It draws one of six
  shapes: rectangle, ellipse, diamond, rounded box, cylinder and cloud. A small arrow on its
  button opens the six; `R` picks the tool with the last chosen shape, `O` with the ellipse, so
  the old keys keep working. A drawn shape can be switched to another kind in the quick bar and
  the inspector.
- Every shape can have a fill and a solid, dashed or dotted outline. The page offers no fill or
  one of six light fills; the board and its files take any colour with transparency, for
  boards written by other tools later.
- Every shape can hold text: double-click it, or press Enter with it selected, to write. The
  text is centred and shrinks to fit, as on a note. Per shape, it can instead keep its size and
  make the shape grow taller, or keep its size and run out of the shape.
- A filled shape is selected and erased anywhere inside it, as a note is; an outlined one only
  at its outline, as now.
- The inspector shows a shape's kind, fill, outline style, width, text size and text fit; the
  quick bar adds the kind and the fill.
- Exports draw the new shapes, fills, outlines and texts; copied shapes paste their texts into
  other programs.
- **BREAKING** for older malzeit only: a board that uses any of this is saved in a new file
  format version, which malzeit 0.2.0 and older refuse as written by a newer malzeit. A board
  with only plain outlined rectangles and ellipses is saved as before and still opens there.

## Capabilities

### New Capabilities

- `shape-text`: writing text inside a shape, how it is laid out, the three ways it fits, and
  how it behaves when the shape is resized, exported or copied.

### Modified Capabilities

- `shape-tools`: the six shape kinds, one shape tool and its chooser, changing a drawn shape's
  kind, Shift for every kind, and fills and outline styles in place of "Outlines only".
- `tool-selection`: the toolbar with the shape tool in place of rectangle and ellipse, and the
  keys `R` and `O`.
- `drawing-style`: fill colours and outline styles, and the style applying to selected shapes.
- `selection`: a click inside a filled shape selects it; a double-click on a shape opens it for
  writing.
- `eraser`: a filled shape is erased anywhere inside it.
- `connectors`: ends stick to every kind of shape.
- `inspector`: the shape's kind, fill, outline style, text size and text fit in the style
  section.
- `quick-bar`: the kind and the fill for selected shapes.
- `board-files`: which boards are saved in the format older malzeit reads.
- `board-export`: SVG draws every shape kind, fills, dashed and dotted outlines and shape texts.
- `clipboard`: shape texts arrive in other programs.
- `undo-history`: writing in a shape and changing a shape's kind are each one change.

No change in `move-and-resize`, where shapes move and resize as rectangles did, or in
`shared-board`, where a shape travels like every other object.
- `shape-recognition`: recognised rectangles and ellipses have no fill and a solid outline, and
  a scenario names the shape tool in place of the rectangle tool.

## Impact

- Engine (`web/src/engine/`): a `shape` object type with a `shape` kind replacing `rect` and
  `ellipse` in memory, drawing and hit testing for the new kinds, fills and outline styles, text
  layout shared with notes, the shape tool, the file format (reading old `rect` and `ellipse`,
  writing them where possible), export to PNG and SVG, the clipboard, recognition and Tidy up,
  which make rectangles and ellipses of the new type.
- UI (`web/src/ui/`): the toolbar's shape button and chooser, the inspector and quick bar
  controls, and `styleChoice.ts`.
- Rooms: no server change; the server checks only an object's id and that its type is text.
- A decision record for the shape model and the format version, amending ADR-6HK9Y5RS.
