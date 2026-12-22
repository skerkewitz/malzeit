# Proposal

## Why

A mind map node named `**d**` in the mind map editor shows the stars, although Mermaid draws bold
text in a mind map and malzeit's notes do too (issue #206). The editor writes every sign that means
something to Mermaid as an entity, the Markdown marks included. For the same reason, renaming a node
whose Markdown was written in the source editor turns its marks into plain characters.

## What Changes

- Bold, italic and code typed as a name format it, and the source keeps their marks as typed.
- A mark counts only at the edge of a word, so `2*3*4` and `snake_case_x` stay as they are.
- A backslash before a star, an underscore or a backtick keeps it as a plain sign, as in notes.
- F2 and a double-click open a name with its marks. A sign that is shown plain, but would format
  when typed, opens with a backslash, so names saved by older versions go on showing their stars.
- All other signs, of Markdown or of Mermaid's syntax, show as typed, as before.
- The file format does not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mindmap-editor`: which signs of a name format it, and how a name opens for editing.

## Impact

- `web/src/engine/mindmapNames.ts` (new) reads and writes names; `web/src/engine/mindmap.ts` uses it.
- `README.md` says what a name can hold. A new decision record holds which marks count.
