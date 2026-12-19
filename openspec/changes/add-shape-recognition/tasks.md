# Tasks

## 1. The recognizer and the prototype

- [x] 1.1 Add `web/src/engine/recognize.ts`: from a stroke's points, the zoom and the settings, a line, arrow, rectangle, ellipse or nothing, and whether a stroke is a head belonging to a given line's end (design, "A geometric recognizer of our own"), with the settings as named constants; verify with Vitest tests on generated point lists for a wobbly box, a wobbly circle, a near-straight line, an arrow in one stroke, a head at either end of a line, a tilted box, a small "o", a written word and a zigzag
- [x] 1.2 Call the recognizer from the pen when live recognition is on, with both triggers (on release, and on hold with the shape shown while held), and show the trigger, the hold time and every tolerance in the `?tune` panel, kept in `localStorage` while tried; verify by drawing with the mouse in the built app with `?tune`
- [x] 1.3 The owner draws boxes, circles, lines, arrows (in one and in two strokes) and handwriting with the mouse and settles the trigger and the tolerances; record the chosen values and anything that felt wrong in a section "Settled by the prototype" in `design.md`, set them as the defaults, and write the trigger and any tolerance a user notices into `specs/shape-recognition/spec.md`; verify with `OPENSPEC_TELEMETRY=0 openspec validate add-shape-recognition --strict`

## 2. Live recognition

- [x] 2.1 Add the switch to the toolbar after the pen (title "Recognise shapes", `aria-pressed`), kept under `malzeit.recognize` in `localStorage` and passed to the engine with `setRecognition`; off at first; verify with browser tests for "Off at first", "Switched on" and "Kept for the next visit"
- [x] 2.2 Replace a recognized stroke with its shape as a second change (remove the stroke, add the shape at its index in its colour and width), binding the ends of a line or arrow through a helper shared with the shape tool; verify with browser tests for "A rough box", "A wobbly circle", "A straight-ish line", "An arrow in one stroke", "A scribble", "A dot", "A tilted box" and "Arrow between two notes", and with the shape tool's browser tests still passing
- [x] 2.3 Turn a recognized line into an arrow when the user's next stroke is a head at one of its ends, forgetting the line on any other change the user makes; verify with browser tests for "Head drawn second", "Head at the start" and "Something else in between"
- [x] 2.4 Check the undo steps of a recognition; verify with browser tests for "Keep the stroke after all" and "Undo a two-stroke arrow"

## 3. Tidy up

- [x] 3.1 Add `tidyUp()` to the engine: recognize the selection's strokes, pair head strokes with lines of the selection, commit one batch and select the results; verify with Vitest tests on a board with strokes, a line object and a note
- [x] 3.2 Show "Tidy up" in the inspector when the selection holds a pen stroke, with "No shape found" when nothing changed, and the hint text otherwise; verify with browser tests for "Strokes selected", "A rectangle selected", "Tidy up a sketch", "Undo a tidy up" and "Nothing to tidy"

## 4. Rooms, documents and trying it

- [x] 4.1 Verify recognition in a room with a browser test with two pages for "A colleague's box" (the stroke shows while drawn, then the rectangle; the colleague's undo leaves it)
- [x] 4.2 Describe the switch and Tidy up in `README.md` (how to use it, and the state line), and keep the `?tune` panel's recognition settings or remove them as the owner decides in 1.3; verify by reading the README against the built app
- [x] 4.3 Run the project's full verification (`python3 dev/check_adr.py`, `OPENSPEC_TELEMETRY=0 openspec validate --all --strict`, the server tests, and in `web/` `npm run check`, `npm run build`, `npm test`, `npm run e2e`) and check that it passes
- [ ] 4.4 The owner draws a sketch with live recognition on and tidies up one drawn with it off; record the result in the pull request

## Workflow follow-up

- Archive the change with `openspec-archive-change` in this pull request, before it is merged.
