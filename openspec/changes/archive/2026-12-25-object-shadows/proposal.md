# Proposal

## Why

A mockup of an interface needs panels, buttons and knobs that look raised, and displays and fields that look sunken (issue #418). malzeit
draws every shape flat; only notes have a shadow, always the same one.

## What Changes

- Shapes of every kind and images can have a shadow: Raised, Sunken, or Custom with an offset, a blur, a colour and a side. None is the default.
- The inspector has a section Shadow with these four, and the settings of a custom one once it is picked. The quick bar stays as it is.
- Copied styles, new shapes, files, rooms, both exports and the agent's tool know shadows. The overview map leaves them out.

No new key.

## Capabilities

### New Capabilities

- `object-shadows`: what throws a shadow, how the looks appear, and what a shadow does not count for.

### Modified Capabilities

- `inspector`: "Sections in the inspector" gets the section Shadow; "Shadows in the inspector" is new. `quick-bar`: no change.
- `copy-style`: "Copy a style" changes for images; "Shadow in a style" is new.
- `drawing-style`: "Shadows of new shapes" is new.
- `board-files`, `board-export`, `overview-map`, `shared-board` and `room-agent` get one requirement each.
- `selection`, `eraser`, `connectors`, `move-and-resize`, `layout`, `arranging`, `frames`, `clipboard`, `undo-history`, `formatted-text`: no change. They go
  by the shape, and picking a shadow is a change of style like any other.

## Impact

- `web/src/engine/`, the controls in `web/src/ui/`, and the file format, which stays at version 20 of malzeit 0.14.0. The server does not change.
- `agent/malzeit-room/`, `testdata/`, a board of this version in `web/tests/fixtures/`, `docs/` and one decision record.
- Shadows of notes stay as they are. Frames, texts, connectors and diagrams get none, and a list of several custom shadows is not part of it.
