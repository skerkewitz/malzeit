# Proposal

## Why

Boards from calls grow to hundreds of notes, texts and diagrams, and finding a word on one means looking for it by eye (issue #83). The browser's
own search finds nothing, as the board is a picture to it.

## What Changes

- Ctrl+F (Command on macOS) and "Find on the board" in the menu open a small panel below the menu: a field, "3 of 12", buttons for the hit before and the next one, and close.
- It finds text in notes, texts, shapes, connectors, names of frames, Mermaid sources, and names and descriptions of images, whatever the case, the accents and the Markdown signs.
- Enter and Shift+Enter go through the hits in reading order, and the view goes along where a hit is not in sight or too small to read.
- All hits are marked on the board, the present one more strongly and with its words. The hits follow the board as it changes.
- Escape closes the search with the present hit selected.
- Ctrl+F works everywhere on the page but in a dialog, in place of the browser's own search. `web/src/engine/keys.ts` has no other command for Ctrl+F there, nor in the editors (ADR-6J3JVQRP).

Not part of this: replacing text.

## Capabilities

### New Capabilities

- `board-search`: what the search finds, in which order it goes through the hits, how the view follows and how the hits are marked.

### Modified Capabilities

- `page-layout`: the menu's new item, where the search panel is, what keeps clear of it, and Zen Mode and the viewing page without it.
- `giving-up`: the search in the order in which Escape ends things.

## Impact

- `web/src/engine/`: new `search.ts` and `boardSearch.ts`; every type of object says which texts it has and where they lie; `engine.ts`, `layers.ts`, `keyboard.ts` and `keys.ts`.
- `web/src/ui/`: a new `SearchPanel.svelte`; the menu, the places of the bars and `App.svelte`.
- Documents: `README.md`, `docs/vision.md`, `docs/glossary.md`, `docs/ui-philosophy.md`, `docs/missing-features.md`, `web/CLAUDE.md`, a decision record.
- The server, the file format and the coding agent's tool do not change.
