# Proposal

## Why

Typing Markdown marks by hand is slow during a call (issue #151). Notes read Markdown since
#82, but `**`, `*` and the marker of each list item have to be typed every time.

## What Changes

- While a note with Markdown on is open for writing, Ctrl+B and Ctrl+I (Cmd+B and Cmd+I on a
  Mac) put the marks for bold (`**`) and italic (`*`) around the selected text, and take them
  away again when the selection already has them. With nothing selected they put an empty
  pair of marks at the caret, with the caret between them.
- Enter at the end or in the middle of a list item starts the next item at the same indent:
  the same bullet, the next number, or an empty box after a box. Enter in an item with no text
  ends the list: its marker goes, and no new item starts.
- Each shortcut and each such Enter is one step of the text field's own undo, where the
  browser offers that, so Ctrl+Z in the field takes back exactly that step.
- Notes with Markdown off, texts and shapes keep the browser's behaviour for these keys.
- The file format does not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sticky-notes`: two new requirements, the formatting keys and lists that continue on Enter.

## Impact

- `web/src/engine/markdownKeys.ts` (new): what a key does to the text and the selection, as a
  pure function.
- `web/src/engine/tools/field.ts`: an option for the note tool that turns the keys on, and
  applying an edit as one undo step of the field.
- `web/src/engine/tools/note.ts`: turns the keys on for Markdown notes.
- Unit tests for the edits, browser tests for the scenarios.
- No change to the server, the file format, rooms or the export.
