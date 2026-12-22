# Design

## Context

A resize goes through `resizeTo` in `tools/select.ts`: the drag keeps proportions when Shift is
held or when any selected object's type says so (`keepsRatio` on the object definitions: texts
and diagrams). A shape that grows is made tall enough for its text by `grown` in `shapes.ts`,
after a resize, a change of style and while writing (`tools/shapeText.ts`). The shape chooser
lists entries (`SHAPE_KINDS`, `ShapeEntry`), and since the corner radius (ADR-6HVT8MTV) an entry
may be a preset of a kind: the rounded box is a rectangle with a radius. Every reader of a board
passes each object through its type's `check`. A room's patch treats place and size as one value
(`GEOMETRY` in `patch.ts`). The issue's Decided points are settled; see proposal.md.

## Goals / Non-Goals

**Goals:** one optional property for every type that can take it; old boards unchanged; nothing
new in the server or in how patches meet.

**Non-Goals:** frames and groups; a stored ratio; a lock control on the board or in the quick bar.

## Decisions

- **`keepRatio?: true` on shapes, images and notes.** Left out when off, so old boards and every
  object that does not keep its proportions are written as before. The check takes only `true`;
  any other value makes the object one malzeit does not draw, as with other wrong values. The
  ratio is not stored: it is `w / h` at the start of each resize. A decision record says this.
- **Who keeps proportions is one function.** `keepsRatio(o)` in `objects/index.ts`: the type's
  `keepsRatio` (texts, diagrams) or the object's own `keepRatio`. The resize drag asks it of each
  selected object, so a selection with one such object keeps the selection's proportions.
- **Square and Circle are entries, not kinds.** `ShapeEntry` gets `square` and `circle`. A shape
  holds `rect` or `ellipse` with `keepRatio`. `entryOf(o)` gives `square` for a `rect` without a
  radius and `circle` for an `ellipse` when they keep their proportions and `|w| = |h|` (to a
  hundredth of a unit, since scaling leaves rounding). The rounded box wins over Square for a
  rectangle with a radius: picking Square sets sharp corners, as every entry but the rounded box
  does.
- **Picking an entry for a selected shape (`reshaped`).** Square and Circle make both sides the
  shorter one about the centre and set `keepRatio`. Rectangle, rounded box and ellipse drop it:
  otherwise picking Rectangle on a square would change nothing that shows, since the shape would
  still show as Square. Diamond, cylinder and cloud keep it as it is. The centre is kept rather
  than the top left corner so the shape stays where it was seen; line ends stuck to it follow.
- **Drawing.** The shape tool constrains the box as Shift does when the entry is Square or Circle,
  and the new shape gets `keepRatio` from `reshaped`.
- **Growing text.** `grownHeight` takes the ratio when the shape keeps it: the box it tries is
  `w = h · ratio` for each height, so the text area widens with it. `grown` sets both sides; the
  top left corner stays, as height alone grows downwards today.
- **New images** get `keepRatio: true` where the engine makes them (`addImages` in `engine.ts`).
  Their box has the picture's proportions, so Fill and Fit look the same as before.
- **Image modes.** The setting is about the box. Fill, Fit and Crop are about the picture in the
  box and are unchanged. In Crop the box is a window; a resize of it keeps the window's
  proportions while the setting is on. No mode switches the setting: whoever wants a box of other
  proportions switches it off first, as the issue says.
- **The change in the inspector.** `StyleChanges.keepRatio` and `rekept(o, on)` in `style.ts`;
  objects of other types are left as they are. It is one `update`, so it is undone like any change
  of style. `Engine.setKeepRatio(on)` acts on the selection. The checkbox sits in a section of its
  own, Size, after the selection's style, since images and notes have no shape section.
- **Rooms.** `GEOMETRY` already makes `x`, `y`, `w` and `h` one value when changes meet, so a
  resize lands whole and two people resizing one object end with one person's size. Nothing
  changes in `patch.ts` or the server; a unit test checks it.
- **Format 13.** The property comes into format 13, which 0.7.0 brings already; no version step.
  Older releases refuse format 13 files, so none drops the property silently.

## Risks / Trade-offs

- [A square that is scaled ends a little off equal, and stops showing as Square] → `entryOf`
  compares to a hundredth of a unit.
- [A wide image in Crop cannot be given a box of other proportions without switching the setting
  off] → intended (issue #171); the checkbox is next to the image's details in the inspector.

## Migration Plan

None: the property is optional, older boards have none and open as before. The 0.6.0 fixtures
hold an image without it, and `tests/old-versions.test.ts` reads them.
