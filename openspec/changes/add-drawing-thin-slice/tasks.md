# Tasks

## 1. Server

- [x] 1.1 Create `server/run.py` and the package `server/malzeit_server/` with the command line (`--host`, `--port`, `--app-dir`) and Python 3.9 compatible code; verify `python3 server/run.py --help` lists the options
- [x] 1.2 Implement the restricted request handler (app folder only, no directory listings, explicit content types, cache headers, short log line); verify with unittest tests for `/`, a file under `assets/`, a 404, and the traversal paths `/../server/main.py` and `/%2e%2e/server/main.py`
- [x] 1.3 Implement binding (all interfaces on 8080 by default, `allow_reuse_address` off on Windows) and the "port in use" exit message; verify with a test that occupies a port and checks the exit code and message
- [x] 1.4 Implement printing the addresses to share (localhost plus each non-loopback IPv4 address); verify with a test of the address function and a test of the start output
- [x] 1.5 Implement the missing-build message and a clean stop on Ctrl+C; verify with a test for the missing `web/dist` and by stopping the server by hand
- [x] 1.6 Add `malzeit.sh` and `malzeit.cmd` that pass their arguments to `server/run.py` (`py -3` first, then `python` on Windows); verify `./malzeit.sh --help` prints the options

## 2. Web project

- [x] 2.1 Create `web/` with Vite, Svelte, TypeScript, Vitest and svelte-check at their current versions, `npm` scripts `dev`, `build`, `check`, `test`, and `web/dist/` git-ignored; verify `npm run build` writes `web/dist/index.html` and the server from group 1 serves it
- [x] 2.2 Add the boundary test that fails when a file under `web/src/engine/` imports Svelte or `web/src/ui/`; verify it passes, and fails on a temporary import added by hand
- [x] 2.3 Add a test that the built `index.html` references only paths on the same server; verify it passes after `npm run build`

## 3. Canvas and navigation

- [ ] 3.1 Implement the camera module (view `{x, y, zoom}`, canvas to screen and back, zoom at a point, clamping to 0.1 to 8, wheel delta to zoom factor); verify with Vitest tests for the point under the pointer staying fixed, the limits, and line-mode wheel deltas
- [ ] 3.2 Implement `createEngine` with the scene and live canvases, sized to the window and the device pixel ratio, and redraw on resize; verify by hand that the canvas fills the window without scroll bars and stays sharp with browser zoom at 200%
- [ ] 3.3 Implement panning (middle button, space with left button) and wheel zoom, with page scroll, page zoom and the context menu suppressed on the canvas; verify by hand against the `canvas-navigation` scenarios
- [ ] 3.4 Add the Svelte zoom display that shows the percentage and resets to 100% on click, through `onViewChange` and `resetZoom`; verify by hand that it follows the wheel and resets

## 4. Freehand pen

- [ ] 4.1 Implement the smoothing (stabiliser with strength and minimum distance, last raw point on release) and the midpoint quadratic curve builder; verify with Vitest tests that consecutive segments meet at midpoints with equal tangent directions, that close points are dropped, and that the stroke ends at the raw last point
- [ ] 4.2 Implement drawing: pen active on load, pointer capture, coalesced events, live layer redrawn once per animation frame, finished strokes moved into the scene, a dot on a click, black round strokes with a width in canvas units; verify by hand against the `freehand-drawing` scenarios
- [ ] 4.3 Implement stroke IDs with `crypto.getRandomValues`; verify with a Vitest test for format and that two IDs differ, and by hand that drawing works when the app is opened through the machine's network address
- [ ] 4.4 Add the tuning panel shown with `?tune` (strength, minimum distance, width; kept in `localStorage`), calling only `setSettings`; verify by hand that changes apply to the next stroke and survive a reload

## 5. Records, docs and CI

- [ ] 5.1 Write the record for rendering with the Canvas 2D API with `dev/new_adr.py`, its reasons and alternatives taken from `design.md`; verify `python3 dev/check_adr.py` passes
- [ ] 5.2 Extend `.github/workflows/check.yml` with a Python job (3.9 and newest: `python -m unittest discover -s server/tests -t server`) and a web job (Node 22: `npm ci`, `npm run check`, `npm test`, `npm run build`); verify CI passes on the pull request
- [ ] 5.3 Update `README.md` (build and run commands, layout, state), `CLAUDE.md` (verify commands, code layout) and `.gitignore`; verify each documented command runs as written in a fresh worktree

## 6. Trying it

- [ ] 6.1 Run the server from a fresh build and go through every scenario of the three specs by hand in Chrome and Firefox; record the result in the pull request
- [ ] 6.2 Open the app from a second machine on the same network through a printed address; record in the pull request whether it worked, and in `docs/vision.md` under open questions what it showed

## Workflow follow-up

- After the owner has tried the drawing, write the smoothing defaults found into the `freehand-drawing` spec as a follow-up to this change.
- Archive the change with `openspec-archive-change` in this pull request, before it is merged.
