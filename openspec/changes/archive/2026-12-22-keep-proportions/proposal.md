# Proposal

## Why

A square or a circle can be drawn with Shift, but nothing keeps it one: the next resize without
Shift distorts it. The same goes for images such as logos and screenshots, which take any
proportions unless Shift is held. Figma has "Lock aspect ratio" for this (issue #171).

## What Changes

- Shapes, images and sticky notes get a setting, Keep proportions. While it is on, any resize of
  the object keeps the ratio of its width to its height, as if Shift were held. Shift stays the
  way to keep proportions once, for any object, and does not switch the setting on.
- Switching the setting on or off never changes the size. The ratio is not stored apart: it is
  the width and height the object has.
- When several objects are resized together and one of them keeps its proportions, the whole
  selection does, as it does today with a text or a Mermaid diagram.
- A shape whose text grows (`fit: "grow"`) and that keeps its proportions grows in width as well,
  in the same ratio.
- The shape chooser gets Square and Circle. They are presets, not kinds: Square draws a rectangle
  and Circle an ellipse, both with equal sides and with Keep proportions on, without Shift.
  Rectangle, Rounded box and Ellipse draw with it off.
- With a shape selected, Square or Circle shows as chosen when the shape keeps its proportions
  and its sides are equal. Picking one makes both sides as long as the shorter one and keeps the
  rest; picking Rectangle, Rounded box or Ellipse switches the setting off.
- New images have Keep proportions on. Images of saved boards stay as they were, with it off.
  New notes have it off.
- The inspector has a Keep proportions checkbox for selected shapes, images and notes. It works
  on several objects at once and is undone like any other change.
- The image modes Fill, Fit and Crop keep their meaning: they are about how the picture sits in a
  box whose proportions differ from the picture's. Keep proportions keeps the box's own
  proportions, in Crop as well, so whoever wants a box of other proportions switches it off first.
- The file format stays at 13, the version 0.7.0 brings already (corner radius, #169): a shape,
  image or note may hold `keepRatio: true`. Older releases refuse format 13 anyway.
- Out of scope: frames and groups; a lock button on the board; a stored ratio of its own.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `move-and-resize`: objects that keep their proportions; a selection with one of them keeps the
  selection's; an image no longer takes any proportions by default.
- `shape-tools`: Square and Circle in the chooser; what a selected shape shows; picking them.
- `images`: new images keep their proportions; how that goes with Fill, Fit and Crop.
- `sticky-notes`: notes start without it and can keep their proportions.
- `inspector`: the Keep proportions checkbox.
- `shape-text`: a growing shape that keeps its proportions grows in width too.
- `board-files`: a file holds the setting; images of older files open without it.

Other specs, no change: drawing-style (the setting is no style; only the chosen shape entry gives
it to new shapes), undo-history (a change of the setting is one change, said in `inspector`),
clipboard, board-storage and shared-board (the setting is a property of the object, copied, kept
and shared as any other; a resize already sends the place and size together as one value, so two
people resizing one object end with one person's size), quick-bar (the shape menu shows the two
new entries through the chooser, nothing else), selection, connectors, eraser, board-export (the
setting changes nothing that is drawn).

## Impact

`web/src/engine/types.ts` (the property, the entries), `objects/*.ts` (check of shapes, images and
notes; who keeps proportions), `shapes.ts` (entries, `entryOf`, growing with the ratio),
`style.ts` and `commands.ts` (presets, the new change of the setting), `engine.ts` (new images,
`setKeepRatio`), `tools/shape.ts`, `tools/select.ts`, `tools/shapeText.ts`; `ui/Inspector.svelte`,
`ui/styleChoice.ts`, `ui/icons.ts`; `docs/ui-philosophy.md`, `docs/missing-features.md`, and a
decision record for the property.
