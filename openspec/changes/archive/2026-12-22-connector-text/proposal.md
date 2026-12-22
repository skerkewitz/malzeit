# Proposal

## Why

Lines and arrows cannot carry words. People put a loose text beside an arrow, and it stays behind when
a box moves (issue #210). Data models also want a text at each end, for "1" and "n".

## What Changes

- A connector can carry a text on its line and one at each end. Each is written by a double-click at
  its place or from the More menu; Enter opens the one on the line.
- The text on the line lies in a gap of the line, or beside a line too short for a gap. It can be
  dragged along the line and keeps its share of the way. The texts at the ends stand beside the line.
- All texts follow the connector when it is moved, bent, rerouted or stuck elsewhere.
- Connectors get the text size and the Markdown switch in the inspector.
- The texts take part in selection, erasing, copying as plain text, PNG and SVG, and in a room, where
  the question about a text someone else changed is asked for each text by itself.
- The file format rises to 15. Older files open unchanged.

## Capabilities

### New Capabilities

- `connector-text`: the three texts of a connector, where they lie, how they are written and look.

### Modified Capabilities

- `selection`: double-click and Enter open a connector's text.
- `move-and-resize`: a handle under a text shows below it.
- `quick-bar`: the More menu has an entry for each text.
- `inspector`: text size and Markdown for connectors.
- `drawing-style`: the text size applies to connectors.
- `eraser`: a connector's texts count as part of it.
- `clipboard`: a connector's texts are in the plain text.
- `undo-history`: writing one text and sliding it are one change each.
- `shared-board`: two people at the texts of one connector.
- `board-files`: connector texts in a file.
- `board-export`: connector texts and the gap in PNG and SVG.

## Impact

- `web/src/engine/`: a new layout of the texts (`connectorText.ts`), a new writer
  (`tools/connectorText.ts`), and changes to the connector object, select tool, handles, style and
  file format.
- `web/src/ui/`: the More menu and the inspector.
- The server passes objects on as they are and does not change.
- A new decision record, ADR-6HXBF8E1.
