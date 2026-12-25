# Proposal

## Why

Three things malzeit does with the user's board or file are wrong or unsaid. Saving or renaming in a tab that is behind
replaces the newer board another tab kept, and what was drawn there is lost (issue #365). A file opened in a room shows
as unsaved at once (issue #383). The line for dragged files promises to open documents malzeit cannot open (issue #384).

## What Changes

- Only a change of the board makes a tab's board the kept one. A name given, or a file saved, in a tab that is behind
  stays with that tab until its board changes; the kept board keeps its own name.
- Whoever opens a file in a room has no unsaved changes. For the others the board changed, as before.
- While files are dragged, malzeit goes by the kinds it can open. Every other kind it was told gets "malzeit cannot open
  this kind of file". Both outcomes are named only where the browser does not tell the kind, or the kind can be a board file.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-storage`: a rule for saving and renaming beside "Several tabs".
- `board-files`: "Open a file in a room" says who has unsaved changes; a new rule beside "Say what a drop
  will do" says which kinds get which line.

## Impact

- `web/src/ui/storage.ts`, `App.svelte` and `dropHint.ts`; in `web/src/room/session.ts` and the engine's `receive`, the
  server's confirmation of the user's own change no longer counts as another change of the board.
- The file format, the server and the agent's tool do not change.
- ADR-6J36864M is new. There is no design document: the record holds the design.
