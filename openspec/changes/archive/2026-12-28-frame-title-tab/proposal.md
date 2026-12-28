# Proposal

## Why

The name of a frame is grey text above it. Nothing shows that it belongs to the frame or that the frame can be grabbed there, and on a board with
many frames it lies on whatever is above. Some frames, such as the screen of a mockup, need no title at all, but it cannot be hidden (issue #340).

## What Changes

- The name of an outer frame stands in a tab: a small box on the upper edge at the left, only as wide as the name needs, as high on the screen at every zoom.
- The tab has the colour of the outline the frame was given, else of its fill, else grey. The name on it is white or black, whichever can be read there.
- The title of an outer frame can be hidden with a button beside its name in the inspector, for everybody in the room. The frame is then picked at its
  edge and renamed in the inspector, as an inner frame is.
- A press anywhere on the tab picks the frame, and what a tab covers is behind the frame.
- Exported pictures show the tabs as the board does.
- The agent's tool knows the new property.
- The title of an inner frame is still not drawn. Collapsing frames (issue #336) is not part of this; a tab has room for a button later.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `frames`: the tab, its colour, hiding the title, picking and renaming, what a tab covers.
- `inspector`: the button that hides the title.
- `quick-bar`: Rename only for a frame whose title is drawn.
- `board-files`: hidden titles in a file.
- `board-export`: tabs in a picture.
- `room-agent`: the property in the tool.

## Impact

- `web/src/engine/`: the frame's definition, what lies behind a frame, the name field, the search, exports.
- `web/src/ui/`: `FrameFields.svelte`, `Bar.svelte`.
- `agent/malzeit-room/`: `objects.json`, `SKILL.md`; cases in `testdata/objects/`.
- The file format goes to version 22. No new key.
