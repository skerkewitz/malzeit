# Proposal

## Why

Nobody remembers the syntax of every diagram type, such as the brackets for the shapes of a flowchart
(issue #193). The source editor colours the words but does not say which ones there are.

## What Changes

- While a keyword, an arrow or a name used in the diagram is typed, a list beside it offers what fits,
  each entry with a short explanation. In labels, texts and comments, and after a space, it stays away.
- Ctrl+Space or the button Suggest opens the list on demand, also with the brackets for a box.
- An empty source offers the diagram types, each with a small example.
- The arrow keys choose, Enter or Tab takes, Escape closes the list and leaves the editor open.

The entries come from Mermaid's own language package, which malzeit already ships for the colours
(ADR-6HXBGJKS). How much it knows differs by diagram type: Sankey and Ishikawa diagrams get nothing, and neither
does a diagram inside another one.

Not part of this: explanations when the pointer rests on a word, and suggestions in the inspector's source box.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mermaid-diagrams`: new are "Suggestions while typing", "Take or leave a suggestion", "Ask for
  suggestions", "Examples for an empty source", "The place of the suggestions" and "Suggestions for screen
  readers".

## Impact

- `web/src/ui/`: the source editor. The engine, the file format, rooms and the server do not change.
- `README.md`, `docs/ui-philosophy.md`, `docs/missing-features.md`.
