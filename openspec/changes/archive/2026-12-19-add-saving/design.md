# Design

## Context

The board lives only in the engine's memory (`board.ts`). Since `add-selection`, the
clipboard already writes the objects as versioned JSON, `{ "malzeit": 1, "objects": [...] }`,
and checks every pasted object field by field (`clipboard.ts`). The page is not a secure
context when a colleague opens it over plain HTTP, so the File System Access API is not
available, and Firefox lacks it anyway. The engine owns the keyboard and ignores keys typed
into a field. See proposal.md for why saving is needed now.

## Goals / Non-Goals

**Goals:**

- One board format for files, the clipboard and the browser's storage, with one check.
- Saving and opening that work the same over `localhost` and over plain HTTP on the network.
- No lost board on reload or close, without a "leave page?" prompt.

**Non-Goals:**

- Saving on the server, or a list of boards. Rooms will need the server to hold a room's
  board; that is part of collaboration.
- Overwriting the file that was opened (needs the File System Access API).
- Reading older format versions: version 1 is the first.
- Keeping the history across a reload (`undo-history` keeps it to the page visit).

## Decisions

### One format module

`web/src/engine/format.ts` takes over the version and the object check from `clipboard.ts`:

```ts
const FORMAT_VERSION = 1;
serializeBoard(objects): string                // JSON.stringify({ malzeit: 1, objects })
parseBoard(text): { objects } | { error: "not-malzeit" | "newer" | "invalid" }
```

`parseBoard` reports `not-malzeit` when the text is not JSON or has no numeric `malzeit`
field, `newer` for a version above `FORMAT_VERSION`, and `invalid` when an object fails the
check or two objects share an id. A binding to an id that is not in the file is dropped, as a
paste does. The clipboard keeps its HTML wrapping and calls the same check. Files keep the
objects' ids; a paste still gives new ones.

Alternative considered: a file with metadata (name, date, view). The name is the file's own
name, and the view is set from the objects on opening (spec "The view after opening"), so
there is nothing to add yet; the version allows adding fields later (ADR-6HK9Y5RS).

### Saving is a download

`web/src/ui/files.ts` makes a `Blob` of the JSON and clicks a temporary `<a download>` with an
object URL, which works without a secure context. The blob's type is
`application/octet-stream`, so no browser swaps the extension for `.json`. The name follows
the spec "File name"; the date and time are local.

Opening uses a hidden `<input type="file" accept=".malzeit">` and `File.text()`, both
available without a secure context. Dropping uses the board element's `dragover` and `drop`
events; only the first file of a drop is read. The question before replacing unsaved changes
comes after the file has been read and checked, so a broken file shows its message without a
question first.

Alternative considered: the File System Access API (`showSaveFilePicker`), which can overwrite
in place. It is missing over plain HTTP and in Firefox, and two ways of saving would behave
differently for the person running the server and for colleagues.

### The engine replaces the board and reports changes

New engine methods:

- `load(objects)`: finishes the open text or note, replaces the board's objects, clears the
  history and the selection, and redraws.
- `showAll()`: sets the view to the bounds of all objects, centred, zoom
  `min(1, fit with a 40-pixel margin)`, at least `MIN_ZOOM`; for an empty board, 100% at the
  origin.
- `setView(view)` and `getView()`: for the storage.
- `finishWriting()`: finishes an open text or note, as a click outside it would.
- `onBoardChange(listener)`: called after every recorded change, undo, redo and `load`. Live
  steps of a drag are not changes; the change is reported when it is recorded.

The engine stays free of files, storage and dialogs (ADR-6HK9Y68F); `App.svelte` wires them.

### Keys

`App.svelte` listens for `keydown` on `window` in the capture phase, so Ctrl+S and Ctrl+O
(Meta on macOS) are caught also while a field has the focus, before the browser's own
actions; it calls `preventDefault`. Ctrl+S calls `finishWriting()` and then saves. Ctrl+O
opens the file chooser; the key press counts as the user activation the browser asks for.
Both do nothing during a drag.

### Unsaved changes and the title

`App.svelte` keeps `name` (the file name without the extension, or null) and `unsaved`.
`onBoardChange` sets `unsaved`, except for `load`; saving and opening clear it. The question
before opening is asked when `unsaved` is set and the board is not empty. The title is
`• name · malzeit`, with the bullet only while unsaved, and without `name ·` for a board
never saved or opened.

The dialog is a native `<dialog>` opened with `showModal()`, in a small Svelte component, with
"Replace" and "Cancel"; Escape cancels. Messages (a file refused, storage refused) appear at the
bottom of the window and go after a few seconds or on a click.

Alternative considered: `window.confirm()`. It blocks the page, its look differs per browser,
and its buttons only say OK and Cancel.

### The browser's storage

`web/src/ui/storage.ts` keeps one entry in `localStorage`, `malzeit.board`:

```json
{ "malzeit": 1, "objects": [...], "name": "architecture", "unsaved": true,
  "view": { "x": 0, "y": 0, "zoom": 1 }, "tab": "<random id of the writing tab>" }
```

It is written 300 ms after the last board change, after saving and opening, and at once on
`pagehide`, where an open text or note is finished first; `pagehide` also fires on reload and
on closing the tab. A view change alone is written only when this tab wrote the entry last,
so panning in an old tab does not replace a newer board of another tab (spec "Several tabs").
On start, `App.svelte` reads the entry through `parseBoard`; one that fails is ignored and the
page starts empty. A `setItem` that throws (quota, storage switched off) leaves the board as it
is and shows the message once per page visit.

`localStorage` is per origin, so the same address gives the same board, and
`localhost` and a network address keep separate boards. When rooms come, the key will name the
room.

Alternative considered: `sessionStorage`, which survives a reload but not a closed tab; the
owner wants the board back after closing the tab too. IndexedDB holds more, but is
asynchronous, and `pagehide` gives no time to wait for it.

### Toolbar

Save and Open buttons sit before undo and redo, with icons and the titles "Save (Ctrl+S)" and
"Open (Ctrl+O)". The file input and the dialog live in `App.svelte`.

### Decision record

A new record: boards are saved as files through the browser, opened from files, and the
current board is kept in the browser's `localStorage`; the server stores no boards for now.

### Tests

Vitest: `parseBoard` and `serializeBoard` (round trip of every type, refused texts, newer
version, duplicate ids, dropped bindings), and the file name for a given date.

Playwright: saving catches the `download` event and reads the file; opening answers the
`filechooser` event with a file; dropping dispatches `dragover` and `drop` with a
`DataTransfer` that holds a `File`; the file name uses `page.clock` for a fixed time; reloads
use `page.reload()`; a second tab is a second page in the same context, which shares
`localStorage`; a full storage is an init script that makes `Storage.prototype.setItem` throw.

## Risks / Trade-offs

- [A second save of the same board becomes `name (1).malzeit` in the downloads folder] →
  Inherent to downloads; the README says so. Opening that file names the board `name (1)`.
- [`localStorage` holds about 5 MB per origin; a board with thousands of long strokes can
  exceed it] → The message tells the user to save to a file; files have no such limit.
- [Two tabs drawing at the same time: each change replaces the other tab's entry] → Spec
  "Several tabs" makes the last change win; the other tab keeps its board on screen until it
  reloads.
- [The board kept in the browser is readable by anyone using the same browser profile] →
  Same as the downloads folder; nothing leaves the machine (ADR-6HK9Y204).
- [Existing browser tests that reload the page may now see the board come back] → Each
  Playwright test gets a fresh context and so empty storage; tests that reload within one test
  are checked in the tasks.

## Migration Plan

None: nothing was saved before. Rolling back leaves an unused `malzeit.board` entry in the
browser.
