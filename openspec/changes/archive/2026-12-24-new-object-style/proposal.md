# Proposal

## Why

Which settings new objects take over from the last pick was not written down in one place, and three of them behaved
unexpectedly (issue #392): a text size picked for a shape changed the text tool and not the next shape, a size could not be
set for new shapes and connectors at all, and a pick in a pinned quick bar did not count for new objects.

## What Changes

- The text size is remembered separately for texts, shapes and connectors, and the inspector shows it for the shape and the
  connector tool.
- A size picked for several kinds of objects together is remembered for each of them.
- A style picked in a pinned quick bar is the style for new objects too.
- One list says what new objects take over and what they do not. Everything else on it stays as it was.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drawing-style`: "What new objects take over", "What stays with an object" and "A text size for each kind" are new;
  "Style applies to the selection" and "Text size" change.
- `shape-text`: "Text size" changes.
- `connector-text`: "How a connector's texts look" changes.
- `quick-bar`: "Pin a panel to its objects" changes.
- `inspector`: "Style in the inspector" and "Connectors in the inspector" change.

## Impact

- `web/src/engine/`: `styleAfter` in `commands.ts`, `applyStyle` in `engine.ts`, `style.ts`, and the places that make shapes
  and connectors (`tidy.ts`, `tools/pen.ts`, `tools/shape.ts`, `tools/dots.ts`). `web/src/ui/styleChoice.ts`.
- `README.md`, `docs/ui-philosophy.md`. The file format, the server and the coding agent's tool do not change.
