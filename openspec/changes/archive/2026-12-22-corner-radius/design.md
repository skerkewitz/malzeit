# Design

## Context

Shapes are one object type with a `shape` property for the kind (ADR-6HPC35GD). `roundrect` is one
of the kinds; its radius comes from its size (`cornerRadius` in `shapes.ts`). Every reader of a
board, file, clipboard, browser storage and room message, passes each object through the type's
`check` (`objects/shape.ts`), and a room's `set` is checked on the object it gives
(`drawablePatches` in `room/session.ts`). Drawing, hit testing, connector ends and export all use
the one outline from `shapePaths`. The issue's Decided points are settled; see proposal.md.

## Goals / Non-Goals

**Goals:** one stored kind for rectangles with and without round corners; old rounded boxes look
the same after opening; nothing new in the server.

**Non-Goals:** a radius for other kinds; handles on the canvas; the radius as a style for new
shapes beyond the Rounded box entry.

## Decisions

- **`radius` on the shape, one property.** `radius?: number | [tl, tr, br, bl]`, canvas units,
  each 0 to 9999. Written as a number when the four are equal, left out when all are 0. One
  property means two people changing different corners at once end with the last change for all
  four, as decided in the issue. Only `rect` draws it; a reshape to another kind removes it. The
  check keeps it on any kind, since a change of kind and a change of radius meeting in a room
  leave it on another kind, and every reader must take that board as the room holds it.
- **Kinds and chooser entries are two things.** `ShapeKind` is what an object holds: `rect`,
  `ellipse`, `diamond`, `cylinder`, `cloud`. `ShapeEntry` is what the chooser offers: those and
  `roundrect`. The shape tool's chosen entry stays in the style as `shapeKind`; drawing with
  `roundrect` makes a `rect` with radius 16 (`ROUNDED_RADIUS`). The entry a selected shape shows
  is `entryOf(o)`: `roundrect` for a `rect` with a radius on any corner.
- **Migration in the check, not by version.** `check` turns `{shape: "roundrect"}` into `rect` with
  `cornerRadius(w, h)` on all corners whatever the version, so files, the clipboard, browser
  storage and rooms all get it from the one place. The old formula stays in `shapes.ts` for this
  alone. A room's `set` of `shape: "roundrect"` from a browser still on 0.6.0 is rewritten in
  `drawablePatches` to `shape: "rect"` with the radius of the object it lands on, the same in every
  newer browser, so their boards stay equal.
- **Too large a radius scales all four**, by `min(1, side / (r1 + r2))` over the four sides, as CSS
  does. Computed when drawing (`drawnCorners`), never stored.
- **Text area.** Each side of the text area moves in by `max(TEXT_MARGIN, r · (1 − 1/√2))` for
  the larger drawn radius of its two corners: the area's corner then lies on or inside the
  rounded outline. For radii up to 27 this equals the margin, so the text of every old rounded
  box sits where it did.
- **SVG.** A rectangle without radius stays an SVG `rect`; with one it is a `path` of the outline,
  as the other kinds are.
- **Format 13.** `FORMAT_VERSION` goes from 12 to 13 so that 0.6.0 refuses a board with a radius
  instead of dropping it. Reading needs no step by version (see above).
- **Presets.** Quick bar: None 0, Small 8, Large 24 (the old largest radius), Pill 9999 (the
  largest value). The inspector's field takes 0 to 9999.

## Risks / Trade-offs

- [A rounded box resized after opening keeps its old radius instead of following its size] →
  intended (Decided in the issue); it looks the same until resized.
- [Pill is a number, so a rectangle taller than 19998 units is no longer a pill] → far beyond any
  board malzeit is made for (ADR-6HPH4XF4).
- [The radius is not a style for new shapes] → picking Rounded box gives new rectangles 16;
  a style for the radius can come later without a format change.

## Migration Plan

Old files, kept boards and rooms open as described; the fixture of 0.6.0 holds a rounded box and
is read by `tests/old-versions.test.ts` and `e2e/old-versions.spec.ts`.
