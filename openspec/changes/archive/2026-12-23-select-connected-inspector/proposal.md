# Proposal

## Why

Select connected came with the key `C` (issue #298). The review asked for the command only in the quick
bar's More menu and in the inspector, without a keyboard shortcut for now.

## What Changes

- `C` does nothing any more.
- The inspector has a button for Select connected, under the same condition as the item in More: when it
  would add something to the selection.
- What the command selects stays as it is.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `selection`: "Select connected" loses its key, and the scenarios of "Where Select connected ends" no longer name it.
- `quick-bar`: "Select connected in the More menu" shows no key.
- `inspector`: "Select connected in the inspector" is new.

## Impact

- `connected.ts`, `engine.ts` and `keyboard.ts` in `web/src/engine/`; `Bar.svelte`, `Inspector.svelte` and `keys.ts` in `web/src/ui/`.
- `README.md`, `docs/ui-philosophy.md` and `docs/missing-features.md`.
