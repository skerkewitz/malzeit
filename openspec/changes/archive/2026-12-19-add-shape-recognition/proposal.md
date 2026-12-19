# Proposal

## Why

Most of a sketch in a call is boxes, circles, lines and arrows, drawn quickly with the mouse and
the pen. The shape tools draw them clean, but switching tools breaks the flow of drawing, so
people stay with the pen and get wobbly boxes. The first version promises shape recognition
(docs/vision.md): rough strokes become clean shapes, live while drawing if the user switches it
on, or afterwards on a selection.

## What Changes

- A switch in the toolbar turns live shape recognition on and off. It is off at first, and the
  browser keeps the choice for the next visit.
- While it is on, a pen stroke that looks like a line, an arrow, a rectangle or an ellipse is
  replaced by that shape when the user finishes it, in the stroke's colour and width. A stroke
  that looks like none of them stays as it was drawn.
- How the user finishes a stroke for recognition (on release, or by holding the pointer still
  at the end) and how close a stroke has to come to a shape are settled with a prototype before
  they are specified.
- An arrow can be drawn in one stroke, or as a line and then its head as a second stroke; the
  head turns the line just made into an arrow.
- A recognised line or arrow sticks to the objects its ends are on, as one drawn with the line
  or arrow tool does.
- Undo after a recognition gives back the stroke as it was drawn; undoing again removes it.
- "Tidy up" in the inspector turns the strokes of the selection that look like shapes into
  those shapes, as one step that can be undone. It works whether live recognition is on or
  off.
- Recognised shapes are the objects malzeit already has: the file format does not change. In a
  room, the others see the stroke as it is drawn and then the shape.

## Capabilities

### New Capabilities

- `shape-recognition`: turning pen strokes into lines, arrows, rectangles and ellipses: the
  switch for live recognition, which strokes become which shape, arrows from two strokes,
  undoing a recognition, and tidying up a selection.

### Modified Capabilities

- `inspector`: when the selection holds pen strokes, the inspector offers "Tidy up" instead of
  only the hint about Mermaid diagrams.

## Impact

- `web/src/engine/`: a recognizer in plain TypeScript (no library), the pen tool calling it
  when live recognition is on, and an engine call for tidying up the selection.
- `web/src/ui/`: the switch in `Toolbar.svelte`, the button in `Inspector.svelte`, the stored
  choice.
- No change to the server, the file format or the room messages: a recognition is an ordinary
  change that replaces a stroke with a shape.
- `README.md`: the switch and Tidy up in the description of how to use malzeit.
- The recognizer's tolerances and the trigger are first tried behind the `?tune` panel, as the
  pen's smoothing was; the owner settles them before they are specified.
