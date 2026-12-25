# Proposal

## Why

A switched-off part of a user interface is shown pale. Today every fill, outline and text in it needs an opacity of its
own, and what lies on top of each other shows through. Images cannot be pale at all (issue #416).

## What Changes

- An Opacity row in the inspector, from 0 to 100%, for every object but frames. It has a slider and a field.
- An object fades as one picture, and so does a group, which has an opacity of its own. Colours keep theirs, and all of
  them multiply.
- Ungrouping multiplies the group's opacity into what the group held.
- A copied style holds the opacity, and it can be left out when pasting.
- PNG, SVG, the overview map and the picture for a coding agent show it.
- File format version 20: `opacity` and `groupOpacity`. The coding agent's tool knows both.
- No new key.

## Capabilities

### New Capabilities

- `object-opacity`: what the opacity of an object and of a group is, how it looks, and what happens to it.

### Modified Capabilities

- `inspector`: the Opacity row.
- `arranging`: ungrouping a faded group.
- `copy-style`: the opacity in a style, also of an image.
- `drawing-style`: new objects do not take the opacity over.
- `board-files`, `board-export`, `room-agent`: the opacity in a file, in an image and in the tool.
- `selection`, `eraser`, `connectors`, `move-and-resize`, `quick-bar`, `undo-history`, `shared-board`, `layout`, `frames`,
  `formatted-text`: no change; a faded object behaves as any other.

## Impact

- `web/src/engine/fades.ts` (new), the painters, groups, format, commands and copied styles.
- `web/src/ui/OpacityControl.svelte` (new) and `Inspector.svelte`.
- `agent/malzeit-room/`, `testdata/`, the documents, and a new decision record (ADR-6J4VT1RN).
