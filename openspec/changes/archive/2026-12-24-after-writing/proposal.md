# Proposal

## Why

Whether an object is selected after writing depends on how the writing began (issue #389). "Select a box, Enter, type, Escape,
change the colour" needs another click on the box, and Escape followed by Delete does nothing. A frame, on the other hand, stays
selected even after a press on the empty board. And Enter opens notes, texts, shapes, connectors and frames, but does nothing on a
Mermaid diagram, a mind map or an image, which a double-click opens (issue #391).

## What Changes

- After Escape, the object that was written in is selected, whatever it is and however the writing began.
- A press on the board that ends writing does what it does at any other time: on the empty board nothing is selected, on another
  object that one is. It used to end writing and do nothing else.
- With the text and note tools and Keep the tool off, the same holds: the press no longer selects the new text or note.
- Enter opens everything a double-click opens: the source editor of a diagram, the editor of a mind map, cropping of an image.
- Held down, Enter opens once, and does not reach what it opened.
- The quick bar and its More menu show Enter at Edit source, Edit mind map and Crop.

Not in this change: Escape during a drag (issue #390), arrow keys on the board (issue #405), names in the menus (issue #398).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `selection`: "What is selected after writing" and "Enter acts once" are new; "Enter to write" covers diagrams, mind maps, images and locked objects.
- `tool-selection`: "Back to Select after writing" tells Escape from a press.
- `connect-from-dots`: "Dots while writing" and "Click a dot for a connected copy" follow the same rule.
- `pointer-feedback`: the pointer while writing shows what a press will do.
- `images`, `mermaid-diagrams`, `mindmap-editor`: Enter opens cropping and the editors.
- `quick-bar`: "The key that opens" is new.

## Impact

- `web/src/engine/tools/`: `select.ts`, `writing.ts`, `shapeText.ts`, `connectorText.ts`, `frameName.ts`, `tool.ts`;
  `web/src/engine/engine.ts` and `keyboard.ts`; `web/src/ui/Bar.svelte` and `keys.ts`.
- A new decision record. `README.md` and `docs/ui-philosophy.md`. The file format and the messages of a room do not change.
