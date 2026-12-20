# Tasks

## 1. Duplicate

- [x] 1.1 Add `duplicate(ids)` to the engine and Ctrl+D (Command+D) to the key handler, with `preventDefault` also when nothing is selected
- [x] 1.2 Unit tests for placement, row, connections, undo, clipboard untouched, images and the key while writing

## 2. Engine methods for the menu

- [x] 2.1 Add `copyObjects(ids, cut)` through `document.execCommand("copy")`, `writeShape(id)` and `select(ids)`
- [x] 2.2 Unit tests for them

## 3. The More menu

- [x] 3.1 Add the ⋮ icon and `MoreMenu.svelte`
- [x] 3.2 Put More before the pin in `Bar.svelte`, with the items in order, keys per platform, and Export through `QuickBar` to `App`
- [x] 3.3 Browser tests for the items, Copy, Cut, Duplicate on a pinned bar, Edit text, Edit source, Export and closing

## 4. Docs and checks

- [x] 4.1 README keys, `docs/ui-philosophy.md`, `docs/missing-features.md`, `web/CLAUDE.md` if needed
- [x] 4.2 Archive the change, `python3 dev/check_scenarios.py --check`, `python3 dev/verify.py`
