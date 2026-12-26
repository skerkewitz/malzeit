# web/: the browser app

The root `CLAUDE.md` comes first. This file holds what a session working in `web/` otherwise
finds out again each time.

- The browser tests in `e2e/` read the board through `window.malzeit`: its objects, its description and tags (`about`), how they show with a drag or a preview (`drawn`), the
  selection, the view, the people in the room, the pictures, and how the formatted text of a
  Markdown note, shape or text is laid out (`formattedText`: its place, lines, runs, fonts, what each run of code is, markers
  and links, as the tests read no glyphs; `noteLayout` gives a note's layout alone), and where the texts
  of a connector lie (`connectorLabels`), at which size a text is set and how much room it takes (`textSize`), and Mermaid's drawing of a diagram (`drawing`)
  and whether it is the one of its present source (`diagramSettled`; until then the earlier one shows),
  and how many pasted or inserted things and styles wait for the end of a drag (`late`),
  and what the overview map shows and how often it was drawn (`overview`),
  and the open search with its hits, the present one and where its words lie (`search`; `e2e/find.ts` has the helpers).
  `src/ui/App.svelte` sets that
  hook only when the address has `?test` (look for `params.has("test")`). `e2e/fixtures.ts`
  wraps it as `Board`, and `e2e/room.ts` puts several people into one room. The tests compare
  no pictures; they read pixels only to ask whether something is drawn at a point
  (`Board.ink`). A test that needs more from the app adds it to the hook.
- Each test ends by checking that the page logged no error and asked no other host (the
  fixture in `e2e/fixtures.ts`). That is the test of ADR-6J5CE00M. The fixture also logs every
  breach of the Content Security Policy the server sends (ADR-6HR8ZMTT) as an error, so any
  test fails on one; `e2e/policy.spec.ts` checks the policy itself. Code a test runs in the
  page goes to `page.evaluate` as a function or a string, never through `eval` in the page,
  and an exported SVG is measured in an empty page, not in the app's.
- A browser test's title starts with the name of the scenario in `../openspec/specs/` it
  proves, as "Paste twice: a rectangle lands under the pointer each time", or with several
  names separated by "; " before the colon. A test that proves no scenario is tagged
  `@regression` (a detail or a bug found once, under a requirement without a scenario for it)
  or `@internal` (the tuning panel, the hook, the benchmark and the load test).
  `python3 ../dev/check_scenarios.py` lists the scenarios without a browser test and the tests
  without a scenario; with `--check` it is a step of `dev/verify.py` and of CI. Scenarios a
  browser cannot show are in its `ELSEWHERE`, with the test that proves them or the reason none
  does; those of `server` and `room-server` are proven by `../server/tests/`.
- `e2e/late.ts` holds back the scripts or the pictures a page asks for until the test lets them come, for what is
  pasted, inserted or restyled and ready only later (ADR-6J2T828A, ADR-6J2ZX14D).
- Saving asks for the board's description when it has none. `save` in `e2e/files.ts` answers that dialog and gives the file; a test that
  counts changes or undoes after a save calls `describe` first, as the answer is a change of the board. No test handles the dialog itself but
  `about.spec.ts` and `about-room.spec.ts`.
- `Board.tip(control)` rests the pointer on a control and gives its tooltip as
  "Name [key] detail"; the controls have no `title` to read.
- The inspector shows a setting only in the popup of its row, so a test opens the row first: `Board.open(row)` gives the popup, and
  `Board.setting`, `style` and `colours` open the right one themselves, from the tables `ROWS` and `LINE_ROWS` in `e2e/fixtures.ts`. An
  open popup lies over the board and takes the clicks there, and the first Escape closes only it: `closePopup` before a click on the board,
  `deselect` instead of Escape.
- A test waits for the state it needs, never for a fixed time: `expect.poll` on the board, the
  room (`Person.synced`, `Person.joined`) or what the browser kept (`Board.kept`,
  `Person.roomKept`). That something did not happen is shown by something that comes after it:
  a later change the server orders behind it, the pointer that travels with the work in
  progress, or `Board.writesDone` for the board the browser writes `WRITE_DELAY` ms after a
  change. Two waits stay, because time passing is what they test: the load test's pace and the
  room that must outlive the expiry time in `shared-server.spec.ts`. A test that waits for a
  file chooser clicks only after a frame (`openFile` in `e2e/files.ts`), or the click can come
  first and the wait never ends. A test that opens the source editor by a double-click on
  a diagram and then fills it in uses `openAt` (`e2e/sources.ts`): the cursor goes to its place a moment
  after the editor opened.
- Playwright's `mouse.wheel` counts device pixels, and the tests run at two of them to a pixel of the page: the app
  gets half of each turn.
- Touch is tested through the browser's own protocol (`fingersOn` in `e2e/fingers.ts`). Playwright's `hasTouch`
  makes a finger the page's main input, so malzeit shows its viewing page: `people.open` and `people.join` do that
  with `phone`, and a test of a notebook with a touchscreen leaves it out.
- Playwright starts the Python server itself (`playwright.config.ts`), and the server serves
  `dist/`: without `npm run build` first, `npm run e2e` tests the old build. The port is
  `MALZEIT_E2E_PORT`, 8765 by default, so a second checkout running the tests at the same
  time needs another one. `python3 dev/verify.py` builds first and picks a free port. That server holds up to
  1000 rooms (`--max-rooms`), not 100: a room counts as in use for up to 40 seconds after its test ended, and
  the tests of rooms, run on their own, can have more than 100 in use at a time.
- A test that needs a server with other options starts one with `withServer`
  (`e2e/ownServer.ts`). No test asks is.gd (ADR-6J5CE00M): `e2e/short_link_server.py` runs the
  server with a stand-in for it, and `short-links.spec.ts` opens it as `board.test`, a name the
  browser maps to this machine, since a page at 127.0.0.1 asks for no short link.
- `npm run dev` has no proxy to the Python server (`vite.config.ts`). Drawing works there;
  everything under `/api/` does not, so no rooms and no shared pictures. To try a room, run
  `npm run build` and then `../malzeit.sh`. The dev server sends no Content Security Policy
  either: code that breaches it works there and fails only on the build.
- `npm run build` stamps the version, the commit and the time into the app (`src/ui/build.ts`)
  and into `dist/build.json`, which the server reads for its page `/info`. The dev server says
  `dev`. `public/info.css` is that page's style sheet.
- The load test `e2e/load.spec.ts` is skipped unless asked for:
  `MALZEIT_LOAD=1 npx playwright test e2e/load.spec.ts`. It puts eight pages on a board of
  2000 objects for a minute (`MALZEIT_LOAD_SECONDS` changes that), on a server of its own on
  port 8766, and prints the lag of each change and the server's processor time.
- The benchmark `e2e/benchmark.spec.ts` is skipped unless asked for too:
  `MALZEIT_BENCHMARK=1 npx playwright test e2e/benchmark.spec.ts`. It opens generated boards
  (`e2e/boards.ts`) of 1, 9, 25 and 100 4K screens, typical and dense, and an empty one, in a
  window of 3840 x 2160, and prints a table: size as saved, time to open, whether the browser
  keeps it, frames a second and the longest frame while panning and while drawing with the pen, each without the overview map,
  with it and with the hierarchy panel, how long a letter typed into the search takes, memory. `MALZEIT_BENCHMARK_BOARDS=empty,9-dense`
  picks boards; "100-dense" runs only when named. Numbers move with the machine's load: compare
  two builds back to back. The pan rate of the empty board is what redrawing the window costs.
- `npm run guide-pictures` builds the app and makes the pictures of the user guide again (`e2e/guide-pictures.spec.ts`), always the same ones
  as long as malzeit looks the same. `e2e/labels.ts` puts the labels on a screenshot, for these and the glossary's.
- `e2e/glossary-pictures.spec.ts` makes the labelled screenshots of `docs/glossary.md` and is skipped unless
  asked for: `MALZEIT_PICTURES=1 npx playwright test e2e/glossary-pictures.spec.ts`, on a fresh build.
- `npm run check` compiles with `exactOptionalPropertyTypes`, `noUnusedLocals` and
  `noUnusedParameters`: leave an optional property out, do not set it to `undefined`.
- `npm run knip` fails on a file, dependency or export that nothing uses. `knip.json` lets
  through an export used inside its own file. The engine's `src/engine/index.ts` exports
  only what `src/ui/` and `src/room/` use; tests import from the engine's modules directly.
  `npm run jscpd` fails above 2% duplicated lines in `src/` and `../server/`.
- `tests/fixtures/` holds boards saved and kept in the browser by older versions, made by
  their own apps; `tests/old-versions.test.ts` and `e2e/old-versions.spec.ts` open them. A
  change of the format or a new kind of object adds to them: `tests/fixtures/README.md` says
  how, and how to make the files of a new version.
- `tests/shared-cases.test.ts` runs the cases in `../testdata/rooms/`, which the server's
  tests run as well. A change of the rules in `src/engine/patch.ts` or of what a room takes
  changes those cases, and the Python side with them.
- Two tests in `tests/` check rules of the root `CLAUDE.md` and not behaviour:
  `engine-boundary.test.ts` (no Svelte and no `ui/` in the engine) and
  `secure-context.test.ts` (no `crypto.randomUUID`).
