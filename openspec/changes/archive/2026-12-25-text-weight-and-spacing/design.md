# Design

## Context

All layout asks one function how wide a line is. The bundled fonts are variable from 400 to 700, so no file is added.

## Goals / Non-Goals

**Goals:** every place that lays out or draws a text agrees about both properties, and a text without them is laid out and
drawn by the same steps as before.

**Non-Goals:** notes, connectors and diagrams; a preview while pointing at a weight; small capitals.

## Decisions

- How the properties are stored, what bold, code, joined scripts and older browsers do: ADR-6J451XDN.
- A `Face` holds font, weight and spacing. `faceOf` makes it from an object and its text, and `measureIn` binds a measure to it.
- A measure gives a line without the room after its last letter. Formatted text is laid out in pieces, so there each piece
  carries that room and the end of a line takes it off again.
- The field over the board is wider than the text's area by the room of one letter. The browser counts that room to each
  line, so lines break and are centred where the board has them.
- A centred line is drawn half of that room further right, on the canvas and in an SVG.
- An SVG has the spacing in `em`, which does not round.

## Risks / Trade-offs

- The system's font may lack the two weights. The browser then takes the nearest one it has, regular for Medium and bold
  for Semibold, and measures and draws with the same one.
- Kerning stays on in spaced text, as browsers do it.
