# Proposal

## Why

Whether malzeit is worth building depends on one thing first: does drawing with a mouse feel
good? If strokes lag, wobble or look jagged, no collaboration feature will make up for it. This
change builds the thinnest version that can answer that, with the real architecture underneath
(Python server, Svelte around a plain TypeScript canvas engine), so the prototype becomes the
foundation instead of being thrown away. A server that listens on the network also lets us
test early whether colleagues can reach a laptop at all, the biggest open risk in
`docs/vision.md`.

## What Changes

- A Python server, standard library only, that serves the built browser app and prints the
  addresses it can be reached at. Start scripts for Windows and for Linux and macOS.
- A browser app built with Vite: Svelte for the page around the canvas, a canvas engine in
  plain TypeScript.
- An endless canvas on a plain white background that can be panned and zoomed with the mouse.
- A freehand pen that is active as soon as the page loads and draws smoothed strokes, stored
  as vector objects in world coordinates.
- A small tuning panel, shown only when the URL asks for it, to try smoothing settings while
  drawing. It is a prototype aid, not a product feature.
- The project layout for code (`server/`, `web/`), its tests, and CI that builds and tests
  both.

Out of scope: rooms, live collaboration, other tools (shapes, text, eraser, selection), undo,
saving and opening files, export, the release zip.

## Capabilities

### New Capabilities

- `server`: how malzeit's server is started, where it listens, and what it serves.
- `canvas-navigation`: the endless canvas and how a user moves around it (pan, zoom).
- `freehand-drawing`: drawing freehand strokes with the pen and how they are smoothed and
  rendered.

### Modified Capabilities

None; there are no specs yet.

## Impact

- New code: `server/` (Python package and tests), `web/` (Vite, Svelte, TypeScript, Vitest),
  start scripts at the root.
- New development dependencies, all bundled or build-time only: Vite, Svelte, the Svelte Vite
  plugin, TypeScript, Vitest, svelte-check. Nothing is loaded from outside at run time
  (ADR-6HK9Y204).
- CI gains the frontend build and tests and the Python tests.
- `README.md` gets the commands to build and run; `CLAUDE.md` gets the new verify commands.
- One new record: the canvas engine renders with the Canvas 2D API (see `design.md`).
