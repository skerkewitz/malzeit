# Proposal

## Why

Every shape has an outline (issue #277). Coloured areas behind other things, header cells, lanes and the parts of UI
mock-ups, such as knob caps, meters and selected rows (issue #412), look better without one. The ways round it are a width of
0.01, which can still show as a hairline, and an outline in the colour of the fill, which has to be set again with every
change of the fill.

## What Changes

- None is a further outline style, for shapes of every kind. It is offered while a shape has a fill or a text.
- A shape that has None but neither fill nor text is drawn, hit and exported with a solid outline, so that no shape can
  vanish, also when two people in a room each take one of the two away.
- While None is chosen, the outline's colour and width are not offered. The shape keeps them, and its text keeps its colour.
- A shape without fill and outline is hit at its text. Connectors stick to its form and end at its edge.
- Copying a style, new shapes, both exports, both conversions with Mermaid and the agent's tool know it.

No new key, and nothing for Escape to end.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drawing-style`: "Outline styles" changes; "No outline", "When None is offered", "No shape vanishes" and "No
  outline for new shapes" are new.
- `selection`: "Click on a shape without an outline" is new.
- `eraser`: "Only the outline counts" changes; "Erase a shape without an outline" is new.
- `connectors`: "Ends at shapes without an outline" is new.
- `inspector`: "Colour and width without an outline" is new. `quick-bar`: "The quick bar without an outline" is new.
- `copy-style`: "No outline in a style" is new.
- `shapes-to-mermaid`: "Boxes without an outline in the source" is new. `flowchart-conversion`: "Boxes without a line" is new.
- `board-files`, `board-export` and `room-agent` each get one requirement for such shapes.

## Impact

- `web/src/engine/` (shapes, styles, hit tests, connectors, both conversions, the format) and the controls in `web/src/ui/`.
- The file format becomes version 20. The server does not change.
- `agent/malzeit-room/`, `testdata/`, a board of this version in `web/tests/fixtures/`, `docs/` and one decision record.
- Arcs (#413), flat ends (#414), gradients (#417) and shadows (#418) build on this and are not part of it.
