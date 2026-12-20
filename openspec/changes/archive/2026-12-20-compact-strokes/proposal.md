# Proposal

## Why

Pen strokes are over 95% of a board's size, because every coordinate is written with up to 17
digits. Nine typical 4K screens fill 4 of the 5.2 MB the browser keeps, and the board malzeit
is built for, nine 4K screens full of handwriting (about 4,000 objects and 700,000 pen points),
is 25 MB: the browser does not keep it and it cannot be shared as a room (ADR-6HPH4XF4,
issue #33).

## What Changes

- File format version 4: a stroke's points are rounded to a tenth of a canvas unit and written
  as compact text, the first point whole and every other one as the step from the one before
  (ADR-6HRH9JCS). The target board shrinks from 25 MB to about 2.5 MB.
- **BREAKING** for older malzeit: every board is written in version 4, also one without strokes
  that malzeit 0.1.0 or 0.2.0 could have shown. They say a newer malzeit wrote it. The rule
  "saved in the format of the oldest malzeit that shows all of it" goes (ADR-6HRH9KN6).
- Files, clipboard payloads and boards kept in the browser by every older version still open:
  rectangles and ellipses become shapes as before, and the points of strokes move to the tenth.
- The browser keeps its copy of a board in version 4, so the target board fits.
- A room's messages and the server's copy of its board carry strokes as the same compact text,
  so the target board can be shared. The server keeps the text as it is. A stroke a browser of
  version 3 left on a room's board before a newer one joined still reads.
- A benchmark in the repository, run on request, loads boards of 1, 9, 25 and 100 screens and
  reports their size, time to open, whether the browser keeps them and how fast they pan.

Not in it: skipping objects outside the view, reusing the drawn picture while panning, fewer
points per stroke (ADR-6HPH4XF4).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-files`: what a file holds (stroke points as compact text on the tenth); the oldest-
  format rule is replaced by "every board in the newest format, files of every older malzeit
  open".
- `board-storage`: a board kept by an older malzeit comes back; the target board is kept.
- `rooms`: the target board can be shared as a room.

## Impact

- `web/src/engine/format.ts`, new `web/src/engine/strokes.ts`, the pen and `transform.ts`
  (points stay on the tenth), `web/src/ui/storage.ts`, `web/src/ui/room.ts`,
  `web/src/room/session.ts`.
- The server is unchanged: it never read inside objects. A test pins that it passes the text on.
- Tests: format, strokes, clipboard, session, convergence, old-version fixtures (a new set for
  version 4; the develop set of format 3 stays under its commit), browser tests of files,
  images and storage; `web/e2e/benchmark.spec.ts`.
- Docs: `web/CLAUDE.md` (the benchmark), `web/tests/fixtures/README.md`, `docs/ADR.md` and two
  new records.
