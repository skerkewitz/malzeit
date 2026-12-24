# Proposal

## Why

A Mermaid source of more than 50,000 characters never reached the board, and neither the source editor nor the inspector
said so: the text was gone when the editor closed (issue #379). A mind map that grew past the limit in its editor lost the
change in the same way. Signs written by name, such as `#copy;`, turned into code when a flowchart was converted or a node of
a mind map renamed, and a renamed node lost its line breaks (issue #380).

## What Changes

- The source editor and the inspector say that a source is too long, with the limit and its length, and keep the text. It
  stays after the editor closed, which a message says, until it is shortened or discarded.
- The mind map editor and the colours of a mind map say why they do not make a change that has no room.
- Every sign Mermaid draws for a name is that sign in converted shapes and in the names of nodes.
- A renamed node keeps what the user did not touch as it was written: line breaks, signs written by name, tags, quotes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mermaid-diagrams`: "A source that is too long" and "What becomes of a source that is too long" are new, and "Typed text is never lost" names the limit.
- `mindmap-editor`: "What a renamed node keeps" and "A mind map without room" are new.
- `flowchart-conversion`: "Labels are text" names the signs written by name.

## Impact

- `web/src/engine/entities.ts` is the one place that knows signs. It asks `@mermaid-js/core`, a part of Mermaid that is in
  the build already and becomes a direct dependency in the same version.
- `web/src/engine/mindmapNames.ts`, `mindmap.ts`, `flowchart.ts`; `web/src/ui/` for the messages and the kept text.
- The server, the agent's tool and the file format do not change.
