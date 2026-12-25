# Proposal

## Why

`docs/glossary.md` gives each thing in malzeit one name. The page, the specs and the documents still use older ones for six of
them, and three of those are misleading: a frame, a group and a line are objects on the board. Whoever reads "the frame shows
around it" or "the line is gone" has to guess which is meant.

## What Changes

What the board does stays as it is. The names change:

| Old | New |
|---|---|
| Keep the tool | tool selection lock |
| the active tool's row, the pen's row, the row of diagram types | tool option bar |
| the line with the keys of the present action | hint bar |
| the dots around the selected object | connect dots |
| the frame of the selection, the dashed frame of a group | selection border, group border |
| the groups of the inspector | inspector sections |

- On the page one text changes: the tooltip of the lock in the toolbar, and with it the entry for `Q` in the keyboard shortcuts,
  says "Tool selection lock" instead of "Keep the tool".
- A check, `dev/check_names.py`, fails when an old name comes back. It reads the old names from a table in the glossary.

There is no new or changed key.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `arranging`: the new names only.
- `connect-from-dots`: the new names only.
- `connector-text`: the new names only.
- `connectors`: the new names only.
- `drawing-style`: the new names only.
- `frames`: the new names only.
- `giving-up`: the new names only.
- `inspector`: the new names only.
- `key-hints`: the new names only.
- `mermaid-diagrams`: the new names only.
- `page-layout`: the new names only.
- `quick-bar`: the new names only.
- `selection`: the new names only.
- `shape-meanings`: the new names only.
- `shape-recognition`: the new names only.
- `shape-tools`: the new names only.
- `sticky-notes`: the new names only.
- `text-tool`: the new names only.
- `tool-selection`: the new names only.
- `undo-history`: the new names only.

## Impact

The specs named above, the comments and test titles that cite them, README, `docs/ui-philosophy.md`, `docs/vision.md` and the
glossary. A new step in `dev/verify.py` and in CI. The code's own names, such as `keepTool` and `ToolRow.svelte`, stay; the glossary lists them.
