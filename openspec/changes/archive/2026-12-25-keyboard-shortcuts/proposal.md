# Proposal

## Why

Nobody can look up which keys malzeit has. A user finds them one by one in tooltips and menus, and some, such as Space to pan
or Alt for a lasso, are shown nowhere. Whoever adds a key has to search six files to learn whether it is free, and a key
and the label that names it are written separately, so they can come to differ.

## What Changes

- `?` and a new menu item Keyboard shortcuts open the keyboard shortcuts: a dialog with every key, sorted by where it works, and what
  Shift, Ctrl, Alt and Space do while they are held.
- All keys stand in one table in the code. The keyboard handling, the tooltips, the menus and the overview read it.
- A test fails when two commands have the same key at the same place.
- No existing key changes.

Not part of this: keys the user can change, new keys for other commands, and the keys inside a control, such as the arrow
keys in a menu.

## Capabilities

### New Capabilities

- `keyboard-shortcuts`: looking up the keys, what the overview lists, and that a key means one thing at one place.

### Modified Capabilities

- `page-layout`: the menu gets the item Keyboard shortcuts.

## Impact

- `web/src/engine/`: a new `keys.ts` with the table; `keyboard.ts` and `markdownKeys.ts` read it.
- `web/src/ui/`: `keys.ts`, `App.svelte`, `MainMenu.svelte`, `copiedStyle.ts`, `align.ts`, `Bar.svelte`, `Toolbar.svelte`,
  `MindmapEditor.svelte` and `SourceField.svelte`; a new `ShortcutsDialog.svelte`.
- Documents: `README.md`, `docs/glossary.md`, `docs/ui-philosophy.md`, `docs/missing-features.md`, `openspec/config.yaml`.
- The server, the file format and the agent's tool do not change.
- Pull request #447 (Escape gives up every drag) changes `keyboard.ts` too and goes first.
