# Proposal

## Why

A look chosen for a diagram, or a pasted style with a look, is applied once Mermaid has drawn the diagram in it. When
the user is dragging at that moment, nothing changes and no message says so; of a pasted style, the other attributes
are lost too (issue #410).

## What Changes

- Such a style is applied as soon as it is ready, and during a drag when that ends, however it ends.
- It is worked out from the objects as they are then, leaves alone what the user is doing, and is a step of its own.
- Of several styles for the same object, the one asked for last wins.
- When another board is open by then, it is not applied there. No message says so: nothing the user made is missing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `clipboard`: a rule for styles beside the ones for what is added late. `mermaid-diagrams`, `copy-style` and
  `undo-history` do not change.

## Impact

- `web/src/engine/arrivals.ts` takes changes as well, and `giveStyle` in `engine.ts` goes through it.
- The file format, the server and the agent's tool do not change.
- ADR-6J2ZX14D is new and amends ADR-6J2T828A. There is no design document: the record holds the design.
