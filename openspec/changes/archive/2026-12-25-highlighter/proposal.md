# Proposal

## Why

In a call people point at a word in a note or a line in a screenshot and want to leave a mark there (issue #348). The pen
can only circle it: a broad pen stroke hides what it is drawn over, and a see-through colour greys dark text and has to be
set up each time.

## What Changes

- A highlighter in the toolbar, right after the pen, with the key `H`. The table of fixed keys has no other use for `H`.
- Its strokes mix with what they lie on as ink on paper does: dark text stays dark, white takes the colour. PNG and SVG show the same.
- It has six colours of its own and a width of its own, yellow and 24 at first, remembered apart from the pen's.
- Shift draws a straight mark, level or in steps of 45°. Shape recognition and Tidy up leave marks alone.
- A mark is a stroke with one more property, in the file format version 20. The agent's tool knows it too.

## Capabilities

### New Capabilities

- `highlighter`: the tool, how its strokes mix with the board, its colours and width, straight marks, and marks in files, exports and rooms.

### Modified Capabilities

- `tool-selection`: the button, the key, the tool option bar, and that the highlighter stays active.
- `drawing-style`: the width of the highlighter, and that its strokes do not go by the last pick for others.
- `shapes-to-mermaid`: the notice counts highlighter strokes.
- `room-agent`: marks from the tool.

## Impact

The engine (a tool, a property of strokes, a way to multiply in the canvas and in SVG), the toolbar and the style
controls, the agent's tool, and the glossary, README and other documents. No server change.
