# Proposal

## Why

A diagram that is not grouped can be moved by dragging a box around it, but not when another diagram
lies over it or close to it: the box takes in parts of both (issue #298). A connector already stores
what its ends stick to, so malzeit knows which objects belong to the diagram.

## What Changes

- Select connected, `C` or an item in the quick bar's More menu, adds everything that lines and arrows
  connect to the selection, in both directions, until nothing new is found.
- A group counts as one object. Locked objects stay out and end the search, as Ctrl+A passes them over.
- A frame that an arrow sticks to is selected, but the search does not go on through what is in it: one
  arrow to a large frame could otherwise select half the board.
- The item shows only when it would add something.
- The board, its file and the server do not change; only the selection does.

`C` is free in malzeit and is no key of Chrome or Firefox on Windows, Linux or macOS. The nearest other
choices are taken: Ctrl+L goes to the address bar, and Ctrl+Shift+A opens the tab search in Chrome and
the add-ons in Firefox.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `selection`: "Select connected" and "Where Select connected ends" are new.
- `quick-bar`: "Select connected in the More menu" is new.

## Impact

- `web/src/engine/connected.ts` (new), `engine.ts` and `keyboard.ts`; `Bar.svelte`, `keys.ts` and `icons.ts` in `web/src/ui/`.
- `README.md`, `docs/ui-philosophy.md` and `docs/missing-features.md`.
