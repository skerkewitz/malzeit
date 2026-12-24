# Proposal

## Why

What a frame hides cannot be clicked or erased through it, but a box, a lasso, the note tool and the text tool
still reach it: Delete then removes something nobody saw, and typing goes into a hidden note (issue #369).

## What Changes

- A box and a lasso pass over an object that frames hide wholly. One of which some part can be seen is picked as before.
- With the note and the text tool, a click on a frame adds a new note or text and no longer opens one hidden there.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `frames`: "Behind a frame" names writing, box and lasso.
- `selection`: the box and the lasso point there.

## Impact

- `web/src/engine/hidden.ts` is new and says whether frames hide all of an object; `tools/select.ts` and
  `tools/writing.ts` use it and what the click asks already.
- The file format, the server and the agent's tool do not change.
- There is no design document: `hidden.ts` is the only new part and explains itself.
