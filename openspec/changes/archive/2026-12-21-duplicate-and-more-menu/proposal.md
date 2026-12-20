# Proposal

## Why

Making "three more boxes like this one" takes copy, paste and a drag today, and Ctrl+D, which
people from Miro and most drawing programs reach for, opens the browser's bookmark dialog over
the board (issue #123). The actions on a selection are spread over keys nobody sees, the quick
bar and the export dialog; the rule "Show the keys" (`docs/ui-philosophy.md`) says people learn
keys by seeing them, and in a call the hands are on the mouse (issue #124).

## What Changes

- Ctrl+D (Command+D on macOS) duplicates the selected objects: the copies go 40 board units to
  the right of the selection's bounds, become the selection with the Select tool, and are one
  undo step. Connections between copied objects stay, the others are dropped, an image's copy
  shares its picture by hash, and the system clipboard is left alone. The board takes Ctrl+D
  also with nothing selected, so the bookmark dialog never opens over it; while the user types,
  the key goes to the text.
- A More button (⋮) at the end of the quick bar, before the pin, opens a menu of the actions on
  the bar's objects, each with its key: Copy, Cut, Duplicate, then Edit text (one shape) and
  Edit source (one diagram), then Export…, then Delete. An item does what its key does. Copy and
  Cut work without a secure context. The menu closes after a pick, on Escape and on a click
  outside, and works the same on a pinned or moved bar.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `clipboard`: a new requirement "Duplicate".
- `quick-bar`: "What the quick bar holds" gets the More button; a new requirement "The More
  menu".

## Impact

- `web/src/engine/engine.ts`: Ctrl+D in the key handler; new engine methods `duplicate`,
  `copyObjects`, `writeShape` and `select`, which take ids so that a pinned bar can act on its
  own objects.
- `web/src/ui/MoreMenu.svelte` (new), `web/src/ui/Bar.svelte`, `web/src/ui/QuickBar.svelte`,
  `web/src/ui/App.svelte`, `web/src/ui/icons.ts` (the ⋮ icon).
- Tests: `web/tests/`, `web/e2e/`.
- Docs: `README.md` (keys), `docs/ui-philosophy.md` (where actions on a selection go),
  `docs/missing-features.md` if it lists duplicate.
