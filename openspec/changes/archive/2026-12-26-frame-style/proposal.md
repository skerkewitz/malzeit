# Proposal

## Why

A frame is always white with a thin grey edge. Whoever wants a grey or dark one, such as the screen of a mockup, lays a
rectangle into it, which is in the way of every drag, does not grow with the frame and is one more object in the hierarchy
(issue #532).

## What Changes

- A frame has a fill (None, a colour or a gradient) and an outline (colour, width, solid, dashed, dotted or None), as a rectangle has.
- New frames, and all frames on boards people already have, look as before: white, with a thin grey edge that is one screen pixel at every zoom.
- The first change of the outline makes it one that grows with the zoom. Thin, a third kind beside None and Plain, brings the thin edge back.
- None as the outline is offered only while the frame has a fill, None as the fill only while it has an outline.
- In the inspector a frame has the rows Fill, Outline and Stroke. The quick bar of frames has Fill.
- Copy style and Paste style take the fill and the outline along, also between a frame and a shape.
- Ends of connectors stop at the outer side of a thick outline.
- The agent's tool knows the new properties.
- Clicks and drags in a frame do what they did, whatever its fill.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `frames`: how a frame looks, its fill and outline, the thin edge, what shows through.
- `connectors`: ends at a thick outline of a frame.
- `drawing-style`: which picks change frames, and that a pick for frames alone does not change new objects.
- `copy-style`: the style of a frame.
- `inspector`: the rows and popups of a frame.
- `quick-bar`: Fill for frames; the style in the bar leaves frames selected with other objects alone.
- `board-files`: fills and outlines of frames in a file.
- `board-export`, `overview-map`: frames in pictures and on the map.
- `room-agent`: the properties in the tool.

## Impact

- `web/src/engine/`: a new `frameLook.ts`, the frame's definition, the commands of style, copying, connectors.
- `web/src/ui/`: the style choice, the rows and popups of the inspector, the quick bar.
- `agent/malzeit-room/`: `objects.json`, `objects.py`, `drawn.py`, `SKILL.md`; cases in `testdata/`.
- The file format goes to version 21. No new key.
