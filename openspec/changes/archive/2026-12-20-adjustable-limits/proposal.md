## Why

A room's board holds at most 20,000 objects and one change at most 20,000 patches, fixed in the
code (#36). A team that keeps very large boards cannot raise them, and a shared server on a small
machine cannot lower them (#65). The browser does not know the numbers at all: it sends every
change and learns of a refusal only from the server's 413.

## What Changes

- Two command-line options in the style of `--max-rooms`: `--max-objects OBJECTS` and
  `--max-patches PATCHES`, defaulting to 20,000 each. Each takes a whole number from 1 to
  9,007,199,254,740,991, the largest a browser reads exactly; the server does not start with
  any other value and says why. No config file.
- The welcome a browser gets when it joins a room names the room's two limits.
- The browser checks each change of the user's against the limits of the room's welcome before
  sending it. A change the server would refuse is taken back at once, with the same message as
  a refusal from the server; a change within the limits goes to the server as before. Until a
  welcome names them, the browser uses 20,000 and 20,000.
- The shared cases in `testdata/rooms/` may name other limits for a case, and both runners
  check the browser's check against the server's refusals.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `server`: "Limits on a room's board" points to the options; new requirements "Options for the
  board limits" and "The welcome names the room's limits".
- `shared-board`: a new requirement "The browser checks a change against the room's limits".

## Impact

- `server/malzeit_server/cli.py` (options), `server/malzeit_server/rooms.py` (limits per
  `Rooms` and `Room`, the welcome), `server/run.py` (usage line).
- `web/src/room/session.ts` (limits from the welcome, the check before sending).
- `testdata/rooms/` (an optional `limits` key per case), both runners, server and browser tests.
- `README.md` (the options). No new dependency, no change of the file format.
