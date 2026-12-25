# Escape gives up every drag

## Why

Escape means "never mind" for a polygon and for a node dragged in a mind map. In every other drag the key does nothing, and
the change is made when the button comes up (issue #390).

## What Changes

- Escape with the button held gives up the drag, whatever it is: drawing, moving, resizing, reshaping, selecting, erasing,
  dragging a picture while cropping, and moving the view. The board, the selection and the view are as they were at the press.
- The eraser brings back what the drag has erased, and a pen stroke is dropped and not recognised.
- Until the button is up nothing more happens; the tool stays, and the next press starts anew.
- A drag that was given up leaves no step in the history, keeps what could be redone and saves nothing.
- In a room the others see it go back, and what they changed meanwhile stays.
- The line with the keys names Escape during a drag.

## Capabilities

### New Capabilities

- `giving-up`: what Escape does during a drag, for every tool.

### Modified Capabilities

- `key-hints`: Escape is named during a drag, also for the pen and while cropping.
- `shape-tools`: Escape with the button held gives up only the corner of that press.
- `images`: Escape during a drag while cropping gives up the drag; cropping goes on.

## Impact

`web/src/engine/`: the engine, the keyboard, the board, the selection and the tools. No change of the file format, the server or
the agent's tool.
