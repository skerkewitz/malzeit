# Design

## Context

Every field for a number goes through `numberField` in `web/src/ui/typedField.ts`, which gives the value on when the field is left.
The engine shows a style, a frame's grids or a scaling that is no change yet (`previewStyle`, `previewFrame`, `previewScale`) by drawing the
objects with another look; the board itself stays. Colours, the width track and the opacity slider use that already, and
none of it goes to a room.

## Goals / Non-Goals

**Goals:** one way for all number fields, which a new field cannot leave out; the board shows what the change would make.
**Non-Goals:** texts while they are typed, such as a frame's name; sending previews to a room.

## Decisions

**`numberField` takes a `preview` beside `take`, and both are required.** It calls `preview` with each number typed, with null when
there is none, and with null before the number is taken or dropped. A control passes the same change to both, with the same
limits, so what shows is what leaving the field makes.
**A place gets a preview of its own.** `previewPlace` shows the change that `setPlace` would make, computed by the same `place`,
as `previewScale` does with `scale`.
**A preview is made again after each change of the board, and of what others drag.** The engine keeps how to make it, not the objects it made, so what
somebody else changed shows with it and what they deleted does not come back. For the same reason a grid's preview is a
function of the frame's present grids and not a list from the moment of typing.
**A style's preview lets a shape grow with its text**, as the change does. Otherwise a shape would jump on Enter.
**Connectors drawn during a preview are copies.** How a connector is drawn is kept with its object, and the quick bar's place
is the box of the board's own objects. The bar so stays until the change is made.
**The number on the quick bar's text size button waits** for the change, as a wider number would move the bar.
**A typed style names its objects.** When they are gone, nothing is changed, the style of new objects included.

## Risks / Trade-offs

- [On the way to 120 a size of 1 shows] → Accepted; the old size shows again with an empty field, and nothing is changed before the field is left.
- [While somebody else drags an object whose X is typed, the typing person sees it at the typed X, and following the drag in all else] → X is what they are setting; the last change of it wins, as always.
