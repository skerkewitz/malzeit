# Proposal

## Why

People should see what a press or a drag will do before they do it (issue #268). A look through the
tools found four that act on objects without showing which: the eraser, the start of a line or arrow,
the frame tool and the text tool.

## What Changes

- With the eraser, the objects a click would remove show faint while the pointer rests on them.
- With Line and Arrow, the object the start will stick to is highlighted before the press and while
  the line is drawn, as the object at the end is today, with its connection points before the press.
- While a frame is drawn or resized, the objects it will hold are highlighted.
- With the Text tool, the pointer tells a new text from one that a click opens, as it does with the
  Note tool.
- The others in a room see none of this, and what the tools do stays the same. Touch has no resting
  pointer, so there only what shows during a drag is new.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `eraser`: "Show what a click would erase" is new.
- `connectors`: "Show where a start will stick" is new.
- `frames`: "Show what a frame will hold" is new.
- `pointer-feedback`: "The pointer of the Text tool" is new.

## Impact

- `web/src/engine/tools/`, `layers.ts` and `frames.ts`. Files, rooms and the server do not change.
- `README.md`.
