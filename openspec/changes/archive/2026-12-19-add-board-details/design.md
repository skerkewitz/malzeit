# Design

## Context

The board's name lives in `App.svelte` as `name` (null until the board is saved or opened) and
is kept with the board in `localStorage` (`storage.ts`); `defaultName(new Date())` names it at
the first save. Opening a file already does what a new board needs: `engine.load(objects)`
starts a new history and `showAll()` sets the view, and `keeper.changed()` writes the result.
The link dialog (`LinkDialog.svelte`) gets its links from `roomLinks(id, location)` and copies
with `navigator.clipboard` where the page is a secure context and with a selected field and
`execCommand("copy")` elsewhere, because a colleague's page at a network address is not one.
The inspector (`Inspector.svelte`) already switches on the selection: diagram, image, strokes,
else a hint.

## Goals / Non-Goals

**Goals:**
- The board section appears exactly when nothing is selected, also while a tool other than
  Select is active.
- The name field and the copy buttons work on a page at a network address.

**Non-Goals:**
- Clearing a room's board for everyone; a toolbar button or a key for the new board (Ctrl+N
  belongs to the browser and cannot be taken in Chrome).
- Checking a name for characters a file system refuses: the browser cleans a download's name
  itself.

## Decisions

**The inspector gets a `board` prop and callbacks, App keeps the state.** The prop holds the
name, the placeholder (`defaultName(now)`, refreshed when the section appears), whether the
page is in a room, and the room's links. `onrename(text)`, `onnew()`. App trims the text,
sets `name` (null for empty), and calls `keeper.changed()` without touching `unsaved`. The
alternative, the inspector writing to storage itself, would put board state in two places.

**New board reuses the open path.** After the question, `engine.load([])`, view
`{x: 0, y: 0, zoom: 1}`, `name = null`, `unsaved = false`, `keeper.changed()` and
`keeper.claim()`, so that this tab's empty board is the kept one. Unused pictures go at the
next start, as now.

**One question dialog for both.** `ReplaceDialog.svelte` asks about replacing with a file;
the new board and the new room get a small `ConfirmDialog.svelte` with a title, a text, a
confirm label and Cancel, the same look and the same Escape handling. ReplaceDialog stays as
it is, so its tests do not move.

**New room is leave, then share an empty board.** `session.leave()`, then the existing
`startRoom([], screenName, false)`, which creates the room, changes the address, enters it and
opens the link dialog. Between the two the own board is not shown, so the page does not flash
it. If creating the room fails, the user ends on the own board with the existing message, as
after a failed share.

**The copy helper moves out of LinkDialog** into `ui/copy.ts` (`copyText(text, field)`), used
by the dialog and the inspector, so both behave alike outside a secure context. The room's
links are fetched once on entering a room and kept in App, as the dialog's are.

## Risks / Trade-offs

- [The name field sits where the hint was, and someone may type a name meaning to write on
  the board] → The field is labelled "Board name"; board keys typed there do not reach the
  board (inspector spec, "Keys in the inspector").
- [A new board drops a board whose unsaved work was not wanted gone] → The question names the
  loss; the old board stays only in a file, as when opening one.
