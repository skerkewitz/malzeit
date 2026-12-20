# Proposal

## Why

Every comparable tool has connectors that bend or curve and end in more than one kind of head;
malzeit draws straight lines and arrows only (`docs/missing-features.md`, step 1 of the second
version, issue #77). Relationships are now stored as a property of the dependent object and
derived on every board (ADR-6HRMMRE9), which connectors need to stay attached in a room. A
prototype on the branch settled how they feel; Stefan chose the answers this proposal specifies.

## What Changes

- Line and arrow become one object, the connector: a line between two ends with an optional head
  at either end, solid, dashed or dotted, straight, elbow or curved, in the three widths.
- One toolbar button for connectors, built like the shape button: it shows Line or Arrow,
  whichever was chosen last, and a small arrow opens the two. `L` picks it with Line, `A` with
  Arrow. Line draws without heads, Arrow with an open arrow at the end.
- Eight head shapes for either end: none, open arrow, filled triangle, hollow triangle, filled
  diamond, hollow diamond, filled circle and bar.
- The route is chosen, never guessed: straight, elbow (horizontal and vertical segments that
  leave a shape from the side nearest the stuck point) or curved.
- A selected connector has a handle in its middle. Dragging it bends a curve, moves the middle
  segment of an elbow, and turns a straight connector into a curve.
- A connector whose end sticks to an object is drawn only up to that object's outline, aimed at
  the place the end sticks to, so its head sits on the edge. Where it sticks is stored as before.
- The inspector shows a connector's start head, end head, line style and route; the quick bar
  adds the two heads and the route. The same controls set the style of new connectors.
- Exports draw the routes, heads and dashes; undo, the clipboard and rooms treat a connector as
  they treated lines and arrows.
- **BREAKING** for older malzeit only: boards are saved in file format version 5, which malzeit
  of version 4 and older refuses as written by a newer malzeit. Lines and arrows of every older
  file, and of a room whose board an older malzeit began, are read as connectors.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `connectors`: the connector object, its heads, line styles and routes, bending, and ends drawn
  up to their target's outline; its purpose now covers connectors.
- `shape-tools`: the connector tool with Line and Arrow in place of the line and arrow tools,
  and its chooser.
- `tool-selection`: the connector button in place of the line and arrow buttons; `L` and `A`.
- `selection`: a selected connector shows its bend handle.
- `move-and-resize`: dragging the bend handle; resizing scales a bend.
- `drawing-style`: heads, line style and route apply to selected and new connectors; connectors
  are no longer always solid.
- `inspector`: the connector rows in the style section.
- `quick-bar`: the heads and the route for selected connectors.
- `undo-history`: bending a connector is one change.
- `board-files`: format version 5, and old lines and arrows read as connectors.
- `board-export`: SVG draws routes, heads and dashes.

No change in `eraser` and `clipboard`, whose rules for lines and arrows hold for connectors as
they are; in `shared-board`, where a connector travels like every other object and the room's
version check (ADR-6HR66APX) keeps older malzeit out; or in `shape-recognition`, whose lines and
arrows become connectors without and with an arrow head.

## Impact

- Engine (`web/src/engine/`): a `connector` object type replacing `line` and `arrow`, its path
  (routes, heads, trimming at the outline), hit tests, bounds, transform, the connector tool,
  the bend handle in the Select tool, export to PNG and SVG, the clipboard, recognition and Tidy
  up, and the file format with its migration.
- UI (`web/src/ui/`): the toolbar's connector button and chooser, the connector controls in the
  inspector and quick bar, `styleChoice.ts` and the icons.
- Rooms: no server change; the shared cases in `testdata/rooms/` gain connectors and a board
  begun by an older malzeit.
- Fixtures in `web/tests/fixtures/` of format 4 stay and are read as connectors; a new set of
  format 5 is added.
- A decision record for how a connector and its curve are stored, amending ADR-6HK9Y5RS.
