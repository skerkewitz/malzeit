# Proposal

## Why

Most arrows on a sketch mean "somehow related", and the person drawing does not notice that there is a
choice (issue #216). A word on the arrow needs no legend, also in an exported picture.

## What Changes

- The connector tool's row below the toolbar also holds seven words: yes, no, calls, reads, writes,
  sends, depends on, and "Own…". They are grey until an arrow is drawn between two objects; then one
  click puts the word on that arrow.
- Enter right after drawing such an arrow opens it for a word of one's own, and the connector tool
  stays active. Letters stay the keys of the tools.
- The quick bar of lines and arrows has a menu Word with the same words.
- The tooltips of the words say that an arrow starts at whoever acts.
- The words are ordinary text on the line. The file format, the room's messages and the server do
  not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `connector-text`: the words for a new arrow, when the offer ends, one's own word.
- `tool-selection`: the words in the connector tool's row, also in a narrow window.
- `quick-bar`: Word for connectors.

## Impact

- `web/src/engine/`: the arrow that words are offered for in the engine's state, a command that labels
  connectors, and the connector tool owning an open text field.
- `web/src/ui/`: `ToolRow.svelte`, `Bar.svelte` and the list of words.
- A new decision record, ADR-6HXDHHVG; `README.md`, `docs/vision.md`, `docs/missing-features.md` and
  `docs/ui-philosophy.md`.
