# Proposal

## Why

Anyone in a room can send one change that holds the room's lock for minutes: the server
searches the whole board for every patch, so 8,000 removes on a board of 8,000 objects took
4.3 s, and one 4 MB request holds about 170,000 patches. Every browser in the room repeats the
search. The server also passes on whole numbers of hundreds of digits, which a browser reads as
another number or as Infinity (issue #36).

## What Changes

- The server and the browser find objects by id without searching the board, so applying a
  change costs about as much as its patches, not patches times objects.
- A room's board holds at most 20,000 objects, and one change holds at most 20,000 patches.
  The server refuses a change or a new room above either with status 413.
- The server refuses a request that holds a whole number a browser cannot hold exactly
  (larger than 9,007,199,254,740,991 or smaller than its negative) with status 400.
- A change refused as too large tells the person that the room's board is full; a board
  refused as too large to share says so, instead of the message about pictures it shows today.

## Capabilities

### New Capabilities

### Modified Capabilities
- `server`: "Room messages are checked" refuses whole numbers a browser cannot hold exactly;
  new requirements "Limits on a room's board" (the number of objects and of patches) and "The
  work of a change".
- `rooms`: a new requirement "A board too large to share".
- `shared-board`: a new requirement "A change the room refuses".

## Impact

`server/malzeit_server/rooms.py` (the board with lookups by id, the limits, the number check),
`web/src/engine/patch.ts` (the same lookups
in `applyPatches` and `patchesOf`), `web/src/room/session.ts` (`drawablePatches`),
`web/src/ui/App.svelte` (the two messages), their tests, and `README.md` (the limits).
