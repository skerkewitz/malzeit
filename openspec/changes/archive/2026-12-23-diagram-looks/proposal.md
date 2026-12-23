# Proposal

## Why

Every diagram was black on white. Next to coloured shapes and notes it looks unfinished, and the only way to colour one
was to write style lines into its source, box by box (issue #196). Three types, Sankey, architecture and C4, kept
Mermaid's own colours and fitted neither the board nor the other diagrams.

## What Changes

- A diagram has a look for the whole of it, of every type: Board, Mermaid or Plain. The inspector offers them for all
  selected diagrams, and Copy style takes the look along.
- New diagrams have the look Board. Diagrams saved before have none and stay as they are, which is called Plain.
- Colours of single parts stay style lines in the source, and those win over the look.
- Convert to shapes takes the look's colours over. Convert to Mermaid writes both colours of a coloured box, so that the
  look does not add one.
- A mind map in Board or Mermaid is always coloured, and the inspector lists the colours it is drawn with.
- The file format becomes version 18.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mermaid-diagrams`: the three looks, changing them, and that the source's colours win.
- `inspector`: the choice of the look, and the colours of a mind map in each look.
- `copy-style`: the look is part of a style.
- `flowchart-conversion`: shapes take the colours of the look.
- `shapes-to-mermaid`: which boxes have their colours in the source.
- `board-files`: the look in a file.
- `room-agent`: the look of a diagram from the tool.

## Impact

- The diagram object, its check and drawing in `web/src/engine/`, with the looks in `diagramLooks.ts`; format version 18.
- The inspector and the names of copied attributes in `web/src/ui/`.
- `agent/malzeit-room/` and `testdata/objects/`.
- The server does not change: a room raises its version for a newer browser as before, and older ones leave it.
- `README.md`, `docs/missing-features.md`, `docs/ui-philosophy.md` and a new decision record.
