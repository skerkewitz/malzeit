# Design

## Context

Strokes hold their points as a list of numbers in memory, in files (format 1 to 3), in the
browser's copy and in a room's messages; the server stores a room's objects as the browsers send
them and reads nothing inside an object but `id` and `type`. format.ts wrote each board in the
oldest version that holds it (ADR-6HPC35GD). See proposal.md for why this changes.

## Goals / Non-Goals

**Goals:**
- One compact form of a stroke's points for files, the clipboard, the browser's copy and a room.
- The same objects on every board in a room after the change, as before.
- A benchmark that shows the effect and can be run again later.

**Non-Goals:**
- Changing how strokes are drawn, hit or smoothed; a different object model in memory.
- Any change to the server's code or the patch rules.

## Decisions

- **Encoding**: tenths, first point whole, then steps, each a zigzag variable-length number in
  URL-safe base64 (ADR-6HRH9JCS). The field keeps its name, `points`, with a string for a value,
  so a `set` of `points` stays a `set` of one property and the merge rules do not change.
- **Plain numbers in memory, on the tenth**: the engine keeps `points: number[]`, so drawing,
  hit testing, recognition, export and transform are untouched. The pen rounds the points when
  a stroke ends and `transform` rounds them after a move or resize (`strokes.ts`, `onTenth`). A
  number `k / 10` written and read again is the same number, so the author's board and the
  others' boards agree exactly; the convergence test compares them.
- **Conversion at the edges**: `storedObject` and `storedPatch` (format.ts) write the compact
  form; `readStored` reads it. Files and the clipboard go through `boardData` and `readBoard`,
  the browser's copy through `storedForm` and `parseBoard`, a room through the session:
  outgoing changes, the last batch and the work in progress are written with `storedPatch` and
  `storedObject`, and the welcome, changes and work in progress that arrive are read with
  `readStored(…, { either: true })`. Alternative: compact points in memory too; it would touch
  every module that reads points, for no gain beyond the edges.
- **Lists still read from a room**: a room begun by a browser of version 3 holds lists; when a
  browser of version 4 joins, the room takes the older one out (ADR-6HR66APX) but the board
  keeps its lists. Every browser of version 4 reads both forms the same way, so boards agree.
- **Migration on reading**: `readBoard` takes versions 1 to 4. Below 4, `checkedObject` reads
  the old object and rounds stroke points to the tenth (rectangles and ellipses already became
  shapes there); from 4, `readStored` requires the text. A version-4 file with a list of points,
  or with text that does not decode, is refused as an object malzeit cannot draw.
- **Always the newest version** (ADR-6HRH9KN6): `oldestForm` and `isPlain` go; `storedForm`
  takes their place for the browser's copy.
- **Decoding limits**: at most 11 characters a number and every coordinate a safe whole number of
  tenths, so a crafted text cannot make a value a browser does not hold exactly.
- **Fixtures**: the `develop` files of format 3 become `develop-09d7d29`; new `develop` files of
  format 4 are made by `make-fixtures.spec.ts` from this build.
- **Benchmark**: `e2e/benchmark.spec.ts`, skipped unless `MALZEIT_BENCHMARK=1`, opens files made
  from `e2e/boards.ts` through the Open menu (from disk, past Playwright's 50 MB limit on
  buffers), checks the browser's copy, and pans with the middle button: the button goes down
  through Playwright and the moves are sent in the page, one a frame, so the round trip to
  Playwright does not count. An empty board gives the cost of redrawing the window alone.
  `tests/big-board.test.ts` checks the sizes the specs promise for the target board.

## Risks / Trade-offs

- [A move adds rounding: a stroke moved many times drifts by up to a twentieth of a unit each
  time] → invisible at any zoom; rounding is to the nearest tenth, so repeated moves by whole
  units do not drift at all.
- [Older malzeit cannot open new files] → accepted (ADR-6HRH9KN6); the message says a newer
  malzeit wrote the file.
- [A browser that goes back to an older malzeit loses its kept board] → rare; the board stays in
  the storage and comes back when the newer malzeit is opened again.
- [Pan rate in headless Chromium without a graphics card is bound by redrawing a 4K window] →
  the empty board is reported as the floor; compare builds back to back.

## Migration Plan

Nothing to run: old files and kept boards come up to version 4 when read. Rooms live in the
server's memory and end with the server, which serves one build; a tab of the older build is
taken out of a room of version 4 and told to reload.
