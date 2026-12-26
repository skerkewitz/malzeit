# Proposal

## Why

Only its file name says what a saved board is about, and without a name that is `malzeit-` with the date and time. Whoever looks
for one of 100 `.malzeit` files, or asks a coding agent to find it, has to open them one by one (issue #527).

## What Changes

- A board has a description, a short text about all of it, and tags, a list of short words. Both belong to the board, like its
  grid and its palette: they are in the file, in the browser's copy and in a room, and changing them can be undone.
- One dialog, Description and tags, holds both. The main menu opens it at any time.
- Save asks for the description with this dialog when the board has none, and saves once there is one. **BREAKING** for the habit
  only: the first save of a board takes one more step.
- In a file both stand in one line near the start, before the objects, so that a text search over a folder finds it.
- The agent's tool reads and sets both in a room, and its skill says how to search files for them.
- Not part of it: a list or a search of saved boards in malzeit, and a thumbnail in the file.

## Capabilities

### New Capabilities

- `board-description`: the description and the tags of a board, the dialog, and that saving asks for the description.

### Modified Capabilities

- `board-files`: saving needs a description, where both stand in a file, and a new board has neither.
- `page-layout`: the item in the main menu.
- `undo-history`: a confirmed dialog is one change.
- `room-agent`: the tool reads and sets both.

## Impact

- Format version 21: an older malzeit would not open a file with the new entry (ADR-6HRH9KN6).
- `web/src/engine/about.ts` is new; `board.ts`, `patch.ts`, `format.ts`, `commands.ts` and `engine.ts` know one more entry.
- `web/src/ui/DescriptionDialog.svelte` is new; `App.svelte` and `MainMenu.svelte` use it.
- `agent/malzeit-room/`: `about.py`, `objects.json`, `SKILL.md`. The server needs no change.
- No new key.
