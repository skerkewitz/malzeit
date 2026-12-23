# Proposal

## Why

A flowchart drawn on the board cannot leave it as text, for a README, a wiki or a pull request. Its shapes and
connectors hold all that a Mermaid flowchart needs (issue #211). It is also the way back for a flowchart that was
converted into shapes (#96).

## What Changes

- "Convert to Mermaid" in the More menu puts a Mermaid diagram beside the selected shapes, which stay. It is there
  whenever the selection has something to convert.
- Shapes, and sticky notes with a connector, become boxes; connectors between them arrows; frames subgraphs. What
  Mermaid lacks becomes the nearest thing it has.
- One notice says what the diagram leaves out.

## Capabilities

### New Capabilities

- `shapes-to-mermaid`: what is converted, and what the source looks like.

### Modified Capabilities

- `quick-bar`: the item in More, also for locked objects.

## Impact

- `web/src/engine/flowchartSource.ts`, `mermaidLabel.ts` and `flowchartShapes.ts`, the engine, and `Bar.svelte`.
- `@mermaid-js/diagram-flowchart`, which Mermaid itself brings along, is named as a development dependency: the unit
  tests read the sources with its parser.
- A new decision record, ADR-6HYGAVFX.
- `README.md`, `docs/missing-features.md` and `docs/ui-philosophy.md`.
