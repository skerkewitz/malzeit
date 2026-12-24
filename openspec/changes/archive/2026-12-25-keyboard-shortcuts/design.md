# Design

## Context

Keys are read in `engine/keyboard.ts` (four tables), `engine/markdownKeys.ts`, `ui/App.svelte` (files, Zen Mode),
`ui/copiedStyle.ts`, `ui/MindmapEditor.svelte` and `ui/SourceField.svelte`. What controls show comes from `ui/keys.ts`, `TOOL_KEYS`,
`ui/align.ts` and texts written in place, as "Ctrl+D" in `Bar.svelte`. The engine imports nothing from `ui/`.

The keys of a running action are data beside the code that reads them (ADR-6J149YDE), because only the tool knows when a
key makes a difference. That stays.

### The keys today

This is the content of the table. Ctrl is Command on macOS.

**On the board**

| Key | Does |
|---|---|
| V, S, P, R, T, N, F, E | Select, Lasso, Pen, Shape, Text, Note, Frame, Eraser |
| L, A, O | Line, Arrow, Ellipse |
| M | Insert a flowchart (Mermaid) |
| Q | Tool selection lock |
| G | Grid |
| Z | Zen Mode |
| Enter | Open the selected object, or write a word of one's own on the arrow just drawn |
| Escape | End what is going on, then go out of a group or select nothing |
| Delete, Backspace | Delete |
| Ctrl+Z | Undo |
| Ctrl+Y, Ctrl+Shift+Z | Redo |
| Ctrl+A | Select all |
| Ctrl+C, Ctrl+X, Ctrl+V | Copy, cut, paste |
| Ctrl+D | Duplicate |
| Ctrl+G, Ctrl+Shift+G | Group; ungroup or remove a frame |
| Ctrl+Shift+L | Lock, unlock |
| PgUp, PgDn | To front, to back |
| Shift+PgUp, Shift+PgDn | Forward, backward |
| Alt+A, Alt+H, Alt+D | Align left, centre, right |
| Alt+W, Alt+V, Alt+S | Align top, middle, bottom |
| Alt+Shift+H, Alt+Shift+V | Distribute across, down |
| Ctrl+Shift+C, Ctrl+Shift+V, Ctrl+Shift+Alt+V | Copy style, paste style, paste parts of style |
| Ctrl+O, Ctrl+S, Ctrl+Shift+E | Open, save, export |
| ? | Keyboard shortcuts (new) |

Ctrl+Shift+D is taken and does nothing, so that the browser's bookmark dialog does not open.

**While writing with Markdown:** Ctrl+B bold, Ctrl+I italic, Enter the next list item, Tab and Shift+Tab indent and outdent.

**In the mind map editor:** Tab sub-node, Enter sibling, F2 or typing names, Delete and Backspace remove, the arrow keys go to a
neighbour, Alt+Up and Alt+Down change the order, Escape ends, Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z undo and redo.

**In the source editor:** Ctrl+Space suggests, also on macOS with Control.

**Held, with the mouse**

| Key | Rule |
|---|---|
| Shift | Keeps to something regular: steps of 45°, equal sides, the proportions. With a click or a box it adds to the selection |
| Ctrl | Places freely, without snapping. A Ctrl+click opens a link or ticks a box |
| Alt | A drag on an empty spot selects with a lasso |
| Space | A drag moves the view, as with the middle button |

**Free on the board:** B, C, D, H, I, J, K, U, W, X, Y, the digits and the function keys. The arrow keys are meant for moving the
selection (issue #405). Tab moves the focus through the page. Ctrl with N, T or W belongs to the browser and cannot be used.

## Goals / Non-Goals

**Goals:**
- A key is written once; whoever adds a command without a key's words, or a key without a command, gets a compile error.
- The keyboard handling behaves as before, also where the layout or macOS changes what a key types.

**Non-Goals:**
- Merging the listeners. Each place keeps its own, with its own rules on focus and on what comes first.
- The hints of a running action.

## Decisions

**The table is in the engine, `web/src/engine/keys.ts`.** The engine needs it and may not import from `ui/`; the page may import from
the engine. One entry is a command's id with its keys, its place and its words, as
`group: { section: "arrange", keys: ["Ctrl+G"], does: "Group" }`, where the section of the dialog gives the place. Alternative: a table for each place beside its listener. Nobody
would see all keys at once then, which is the point of this change.

**Keys are written as people read them, and one function compares a press with them.** `keyOf(e, place)` returns the command. It holds the
rules that are spread out today: Command counts as Ctrl on macOS, except for Ctrl+Space; with Alt the key's place on the keyboard counts when no plain letter was
typed; plain letters ignore Shift; for `?` what was typed counts, since each layout has it elsewhere.
Alternative: comparing `e.code` throughout. That would swap Y and Z on German keyboards.

**Listeners map ids to functions.** Each place has a `Record` over exactly its ids, so a missing function does not compile. Some keys are only described: copy,
cut and paste arrive as clipboard events, and the held keys are read by the tools. Copy, cut and paste carry `by: "browser"`
and no listener has a function for them; the held keys are a list of their own.

**The label comes from the same entry.** `keyLabel` in `ui/keys.ts` stays the only place that knows the signs of macOS. Tooltips and menus
show a command's first key, the overview all.

**The held keys are four sentences, not a list of cases.** The overview gives the rule, and the hint bar gives the case. A list of cases would repeat what the tools
decide, which ADR-6J149YDE rejected. A new record says that the table holds the fixed keys and the tools keep the hints.

**The overview is a dialog like What shapes mean,** built on `Dialog.svelte`, in columns that become one in a narrow window.

## Risks / Trade-offs

- [A key stops working or works at a new place while the listeners are moved] → Before the move, a unit test presses each key of
  the table above with each combination of modifiers and records the command. The same test runs after it.
- [`does` and the words of a menu item differ, as "Group" and "Group selection"] → Menu items take their label from the table where they
  have the same words today; the scenario "The overview agrees with the menus" compares the keys.
- [Conflicts with pull request #447 in `keyboard.ts`] → Built after it is merged; Escape's words follow what it brings.
