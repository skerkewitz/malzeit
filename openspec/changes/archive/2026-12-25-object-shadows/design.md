# Design

## Context

Shapes and images are flat. The board redraws every object in sight for each frame while it is panned or zoomed, so whatever a shadow costs is paid 60 times a second.

## Goals / Non-Goals

**Goals:** buttons that look raised and displays that look sunken with one click; panning a mockup of 100 shadows without a stutter, also without a graphics card.

**Non-Goals:** shadows of notes, texts, connectors and frames; several custom shadows for one object; a light that can be moved.

## Decisions

**Two looks by name and one plain shadow of one's own** (ADR-6J4ZC45P). The names are saved, not their layers.

**A finished picture per object.** `shadowPictures.ts` keeps it in device pixels, for as long as the outline relative to its box, the look and the zoom stay the
same, so moving an object makes none. Memory has a limit, and beyond it the canvas blurs. The numbers are in the record.

**One place says whether a fill is see-through:** `isSeeThrough` in `shapes.ts`. Only then is the shadow cut out below the shape, as the cut costs time and the fill hides it otherwise.

**The shadow is one property in a room.** The last whole value wins, as for every property (ADR-6HM0645P), so two people who change the blur and the colour at the same moment keep one of the two.

**Reach and box are separate.** What is drawn, and the exported area, hold the shadow; hits, snapping, connectors and the selection border go by the shape.

## Risks / Trade-offs

- Right after a zoom shadows look soft or coarse for a fraction of a second.
- A board with very many large shadows on a large screen passes the memory limit, and the rest is drawn at the slower rate.
