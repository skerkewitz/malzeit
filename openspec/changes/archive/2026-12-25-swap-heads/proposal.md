# Proposal

## Why

The quick bar of an arrow has a menu for the start head and one for the end head, but nothing that swaps the two, so
turning an arrow round takes a pick in both menus (issue #492).

## What Changes

- The quick bar's More menu has Swap heads, among the editing items, when only connectors are selected and at least one of them has two different heads.
- The inspector has a button for the same between Start and End, under the same condition.
- Each selected connector swaps its own heads, all in one undo step. Nothing else of it changes, and the style of new connectors stays.
- There is no key for it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drawing-style`: what Swap heads does to connectors, and that it is no pick of a style.
- `quick-bar`: the item in More.
- `inspector`: the button between Start and End.

## Impact

- `web/src/engine/commands.ts` and `engine.ts`: the command.
- `web/src/ui/Bar.svelte`, `Inspector.svelte`, `StyleControls.svelte`: the item and the button.
- Glossary and UI philosophy. No change of the file format or the agent's tool.
