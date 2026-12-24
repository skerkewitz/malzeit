# Proposal

## Why

A coding agent in a room does not know how large a text is (issue #333): a text object holds its place and font size, and
the rest follows from fonts the tool does not have. So text comes out far too small for its frame, and arrows run
through words. The agent finds that only in pictures (issue #325), which cost time, make small text easy to miss, and are not there when
nobody has the room open in a browser.

## What Changes

- The tool estimates how large texts are, from a table of character widths of malzeit's four fonts. It asks no browser.
- `read` gives the width and height of a text object, and for shapes and notes the size their text is shrunk to, marked
  as an estimate.
- `change --try` changes nothing and says how large the texts would be and what would look wrong.
- The answer of a change lists what probably looks wrong now: text shrunk far below its size, text that runs out
  of its shape or objects out of their frame, objects that partly cover each other, and connectors through texts. At most ten, the worst
  first. `--no-warnings` leaves them out.
- The file format, the server and what people see in the browser do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `room-agent`: six requirements are new, "How large a text is", "Warn of what probably looks wrong", "Short warnings, the
  worst first", "Few warnings, and true ones", "Warn only of what a change made different" and
  "Try a change".

## Impact

- `agent/malzeit-room/`: new `measure.py`, `marks.py`, `drawn.py`, `advice.py` and `widths.json`; small changes in `room.py` and `objects.py`; `SKILL.md`.
- `dev/measure_fonts.py` writes the table from the bundled fonts.
- `testdata/texts/`, which the app's tests and the tool's tests both run, and a hook for the browser tests.
- `README.md`, `CLAUDE.md`, `web/CLAUDE.md`, `docs/missing-features.md`, and a new record (ADR-6J145SFH).
