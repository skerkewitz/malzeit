# Proposal

## Why

With only a freehand pen, a mouse user cannot draw a clean box or a straight arrow, and those
are what sketches of ideas are made of. The pen feels right now (the first slice settled its
smoothing), so the next step is the tools for diagrams: lines, rectangles, ellipses, arrows
and text, an eraser to take things away, and undo so that erasing or a slip of the hand is
never final.

## What Changes

- A toolbar with the tools pen, line, rectangle, ellipse, arrow, text and eraser, each also on
  a key (`P`, `L`, `R`, `O`, `A`, `T`, `E`). The pen stays the tool on load. A tool stays
  active after it was used, as in Paint.
- Line, rectangle, ellipse and arrow, drawn by dragging, with a preview while dragging. Shift
  turns lines and arrows to steps of 45° and rectangles and ellipses into squares and circles.
  Shapes are outlines without fill. Arrows are plain: their ends do not attach to shapes yet.
- A text tool: click to write text at that point, click on a text to change it.
- An eraser that removes every object it touches while dragging.
- Undo and redo for every change to the board (Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z, and two
  buttons).
- Six colours and three widths in the toolbar, used by every tool from the next object on.
  The pen's width now comes from there instead of the tuning panel.
- **BREAKING** for the tuning panel only: its width slider goes away. Smoothing and minimum
  distance stay.

Out of scope: selecting, moving and resizing objects, arrows whose ends stick to shapes (both
come with the selection change), fills, sticky notes, saving.

## Capabilities

### New Capabilities

- `tool-selection`: the toolbar, the keys for the tools, and which tool is active.
- `drawing-style`: the colours and widths and how they apply to new objects.
- `shape-tools`: drawing lines, rectangles, ellipses and arrows, with the Shift constraints.
- `text-tool`: writing and changing text on the board.
- `eraser`: removing objects by touching them.
- `undo-history`: undoing and redoing changes to the board.

### Modified Capabilities

- `freehand-drawing`: strokes take the selected colour and width instead of always black and
  one width.

## Impact

- Engine (`web/src/engine/`): a board model with several object types, hit testing for the
  eraser and the text tool, a history of operations, tool handling, a text editing field.
- UI (`web/src/ui/`): a toolbar component; the tuning panel loses its width slider.
- No server change, no new dependency. Icons are inline SVG in the build (ADR-6HK9Y204).
- `README.md` describes the tools and keys.
