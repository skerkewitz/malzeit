# Design

## Context

Raised and Sunken have one size on every object, and the edge of the fill throws every shadow. The variants were compared in pictures from the real drawing code, and the user chose
the one in which both the size and the strength grow (ADR-6J5JK3YK holds the numbers and what was turned down).

## Goals / Non-Goals

**Goals:** a shadow that is seen at once on a large shape and with a thick outline; small buttons that keep their look; one set of numbers for the board, both exports and the exported area.

**Non-Goals:** other settings of shadows; a change of the file format.

## Decisions

**`shadowsOf(look, size)` is the only place that knows the numbers.** What draws, exports and measures is given a list of plain shadows, as before.

**The outline belongs to what throws the shadow** (`Caster.line`). Around a rectangle or a circle its edge is a path (`edgeOf` in `shapes.ts`), and that throws the shadow. Everywhere else the board draws fill and line on a
canvas that throws the shadow; for one inside, all but what the line leaves of the fill. The SVG gives its filter a path with a fill and a line, and for one inside two colours tell the filter which of the two counts.

**An opaque line covers what lies under it,** so a shadow inside is cut by the fill alone there. A line that lets something through needs the exact cut, on a second canvas.

## Risks / Trade-offs

- Making the pictures of shapes that are no rectangle or circle takes longer than without the line; the record has the times.
- Boards from 0.14.0 change their look.
