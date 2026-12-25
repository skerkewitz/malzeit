# Proposal

## Why

A board can grow far past one screen (ADR-6HPH4XF4), and malzeit has no way to see all of it but zooming out by hand, and none to see
where the view is on it (issue #87). The engine can show the whole board already, but no control or key does it.

## What Changes

- The key `1` and a button show the whole board, at 100% at most.
- The key `2` and a button show the selection, at 200% at most.
- The key `W` and a button show or hide the overview map: a small panel at the bottom right of the board with all objects small, the frames with
  their names, and the view as a rectangle. A click goes there, a drag moves the view along. It is off at first, and the browser remembers the choice.
- The keys work on the board. `web/src/engine/keys.ts` has no other command for `1`, `2` or `W` there. `1` also works in Zen Mode.

Not part of this: search (issue #83) and presenting (issue #407).

## Capabilities

### New Capabilities

- `overview-map`: what the overview map shows, how it moves the view, and that it stays cheap on a large board.

### Modified Capabilities

- `canvas-navigation`: showing the whole board and showing the selection.
- `page-layout`: the three buttons at the bottom left, the place of the overview map, and what keeps clear of it.
- `giving-up`: Escape during a drag on the overview map.

## Impact

- `web/src/engine/`: a new `overview.ts`, and changes to `engine.ts`, `render.ts` and `keys.ts`.
- `web/src/ui/`: a new `OverviewMap.svelte`, and changes to the bottom bar, the hint bar, the quick bars and `App.svelte`.
- Documents: `README.md`, `docs/glossary.md` with its pictures, `docs/ui-philosophy.md`, `docs/missing-features.md`, `web/CLAUDE.md`.
- The server, the file format and the coding agent's tool do not change.
