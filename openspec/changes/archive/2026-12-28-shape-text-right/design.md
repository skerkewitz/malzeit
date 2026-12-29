# Design

## Context

See proposal.md. A shape holds `textAlign: "left"` or nothing, which means centred (ADR-6HWXVPPZ). The painters got a flag `centred` with each
block of lines, and the layout of formatted text marked its centred lines with one.

## Goals / Non-Goals

**Goals:** text aligned right that lies at the same place on the board, in the field, in a PNG, in an SVG and in the agent's estimate.
**Non-Goals:** free texts and notes aligned right (issue #278), the titles of frames (issue #340).

## Decisions

**A further value of `textAlign`** (ADR-6JDYV798). Centred stays the default and is left out.

**Lists, code blocks and tables as in centred text** (ADR-6JDYV798). A list aligned right would have its bullets at a ragged edge.

**One alignment in place of the flag.** A block of lines says `align`, and `LEFT_OF_X` holds which share of a line lies left of the point it is
placed by: 0, a half or 1. Every painter, the search and the box around the words use it, so there is no second flag that could contradict the first.

**A line ends where it does in the field.** The browser counts the spaces typed before a line break or at the end, and lets those at which a line wraps
hang over. The board does the same at the right, so the words do not move when writing starts or ends. In centred text it counts both, as before. The room that letter spacing puts after the last letter lies outside the area, by which the field is wider already.

**The SVG places lines by their right ends** (`text-anchor="end"`), as it places centred ones by their middle. A line of formatted text
with several fonts is placed run by run from the left, as in centred text.

**Shared cases say where lines start.** `testdata/texts/` held only sizes, which are the same for every alignment. Shapes with a `textAlign` now have
`starts` as well.

## Risks / Trade-offs

- [An older malzeit refuses the file] → As with each addition to the format; the version says it is from a newer one.
- [`frame-title-tab` adds to version 22 too] → The list in `format.ts` has a line for each part.
