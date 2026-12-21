# Design

## Context

The engine already has the parts: `copiesAt` (`web/src/engine/clipboard.ts`) makes copies with
new ids and keeps only the links between copies, `addSelected` adds objects as one step, selects
only them and switches to Select. The document's copy and cut events carry Ctrl+C and Ctrl+X,
because they work without a secure context. A quick bar is live (the selection) or pinned; a
pinned bar acts on its own ids, whatever is selected.

## Goals / Non-Goals

Goals: Ctrl+D as issue #123 describes; the More menu as issue #124 describes, on live and
pinned bars. Non-goals: new actions in the menu (arranging, lock, copy style come later), Paste
and Select all in the menu (they act on the board, not on a selection).

## Decisions

- **Engine methods take ids.** `duplicate(ids)`, `copyObjects(ids, cut)`, `writeShape(id)` and
  `select(ids)` act on the given objects, so a pinned bar works the same as the live one, as
  `deleteObjects` and `restyleObjects` already do. Ctrl+D calls `duplicate` with the selection.
- **Placement.** The copies' bounds are centred at the original bounds moved right by their
  width plus 40 units, so the copies' left edge is 40 units right of the originals' right edge.
  Repeated Ctrl+D therefore makes a row.
- **Ctrl+D is always taken.** The key handler calls `preventDefault` for Ctrl+D (with or without
  Shift) whenever the board has the key, so the bookmark dialog never opens; it duplicates only
  without Shift and outside a gesture. Fields and dialogs keep the key as before
  (`notForBoard`).
- **Copy and Cut from a click.** `copyObjects` sets the ids to copy and calls
  `document.execCommand("copy")` inside the click; the engine's copy handler writes those ids
  instead of the selection. Cut is the same copy followed by `deleteObjects`, only when the copy
  happened; a "cut" command is not used because browsers do not fire it without a text
  selection to cut. `navigator.clipboard` is not used: it needs a secure context.
- **Images.** The copy refers to the picture's hash; the picture store and a room's upload skip
  pictures they already have, so nothing is stored or sent again.
- **Export from a pinned bar** first selects the bar's objects (`select`), since the export
  dialog exports the selection, then opens the dialog as Ctrl+Shift+E does.
- **The menu** is its own component, `MoreMenu.svelte`, in the light look of the quick bar's
  other menus (`ChoiceMenu`), opening below the button, aligned to its right edge, or above it
  when there is no room below. It closes on a pick, on Escape (caught before the board, so the
  selection stays) and on a press outside. Arrow keys move between items, as in the main menu.
  Keys are written as the main menu writes them: "Ctrl+" becomes ⌘ and "Shift+" ⇧ on macOS.

## Risks / Trade-offs

- `document.execCommand` is deprecated, but it is the only way to fill the clipboard from a
  click without a secure context, and every browser malzeit supports still fires the copy event
  for it.
