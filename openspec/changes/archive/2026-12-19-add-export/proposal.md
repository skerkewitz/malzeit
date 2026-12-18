# Proposal

## Why

A sketch from a call often has to go somewhere that does not run malzeit: the Teams chat of
the call, a ticket, a wiki page, a slide. The vision lists export as PNG and SVG in the first
version, and the `.malzeit` file is no use to someone without malzeit.

## What Changes

- **Export dialog**: Ctrl+Shift+E (Command+Shift+E on macOS) and a toolbar button next to Save
  open a small dialog. It says what is exported, offers the background, and has the buttons
  Copy image, Download PNG, Download SVG and Cancel.
- **What is exported**: the selected objects when there is a selection, otherwise the whole
  board. The image is cropped to the objects with a small margin. Selection outlines, handles
  and the pointer are not in the image. An empty board has nothing to export: a message says
  so and no dialog opens.
- **Background**: white, like the canvas, or transparent. The choice stays for the next export
  in the same page visit.
- **PNG**: drawn from the objects at twice their size on the board, so it stays sharp on
  high-resolution screens; smaller only when the board is too large for the browser to draw.
- **SVG**: written from the objects (ADR-6HK9Y5RS): shapes, strokes, arrows and notes as
  vector paths; texts and note texts as SVG text in the same font as on the board, so they can
  still be selected and searched.
- **Copy image**: puts the PNG on the system clipboard, ready to paste into a chat. Browsers
  allow this only in a secure context: it works for the person who runs malzeit on their own
  machine (localhost), and the button is not shown to a colleague who opens the board over
  plain HTTP.
- **File names**: the board's name with `.png` or `.svg`, or `malzeit-<date>-<time>` for a
  board never saved or opened, as for `.malzeit` files.
- Exporting does not change the board, the view, the selection, the history or whether the
  board has unsaved changes. A text or note that is open for writing is finished first, as
  for saving.
- **Keys in dialogs**: keys pressed while a dialog is open no longer reach the board, so
  Escape, Delete or a tool key in the export dialog (or the Replace dialog) does not change
  the selection, the board or the tool.
- Out of scope: exports that carry the board so they can be opened again in malzeit (an open
  question of the vision that stays open), PDF, and a chosen scale or size.

## Capabilities

### New Capabilities

- `board-export`: exporting the selection or the whole board as a PNG or SVG image, as a
  download or on the clipboard: the dialog, the crop, the background, the resolution, how
  texts and notes appear in SVG, the file names, and that the board is left as it was.

### Modified Capabilities

None. Exporting adds no undo step and leaves the board's unsaved state alone; `board-export`
says so itself, and `undo-history` and `board-files` need no change.

## Impact

- `web/src/engine/`: an export module without Svelte: the area to export, PNG drawn with the
  existing `drawObject` on a canvas of its own, and an SVG writer built on the same geometry
  (`curveSegments`, `arrowHead`, `noteLayout`). The engine gains one method that exports the
  selection or the whole board.
- `web/src/ui/`: an Export button in the toolbar, the export dialog, the key in `App.svelte`,
  and `download()` in `files.ts` taking a Blob of any type.
- `web/tests/`: unit tests for the SVG writer and the crop. `web/e2e/`: browser tests for the
  downloads (names, size, pixels, background), the selection, the SVG content, copying to the
  clipboard, and the Copy button missing without clipboard access.
- No change to the Python server, and nothing loaded from outside (ADR-6HK9Y204).
- `README.md` describes exporting; `docs/vision.md` needs no change, since export is already
  in the first version.
