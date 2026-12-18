# Design

## Context

The repository has no code yet. The hard constraints that shape this change: the server uses
only the Python standard library (ADR-6HK9Y1XX), nothing is loaded from outside at run time
(ADR-6HK9Y204), the board is vector objects (ADR-6HK9Y5RS), and the browser app is a plain
TypeScript canvas engine with Svelte around it, built with Vite (ADR-6HK9Y68F). See
`proposal.md` for why this slice comes first.

## Goals / Non-Goals

**Goals:**

- A layout for `server/` and `web/` that later changes extend rather than move.
- A clear boundary between the canvas engine and the Svelte UI from the first commit.
- Low input lag and smooth strokes with a mouse, with the smoothing adjustable while drawing.
- Tests for everything that does not need a human eye: server behaviour, camera maths,
  smoothing geometry.

**Non-Goals:**

- Any network protocol beyond serving files. No `/api` yet.
- Performance work for large boards. A full redraw on every view change is fine at this size.
- Browser end-to-end tests. How drawing feels is checked by hand.

## Decisions

### Layout

```
malzeit.sh, malzeit.cmd       start scripts; pass their arguments to the server
server/run.py                 entry point the start scripts call
server/malzeit_server/        the server package
server/tests/                 unittest tests
web/                          Vite project: package.json, vite.config.ts, index.html
web/src/engine/               canvas engine, plain TypeScript, no Svelte
web/src/ui/                   Svelte components
web/dist/                     build output (git-ignored), served by the server
```

The start scripts call `server/run.py` by path, so the server's folder is on `sys.path` and no
installation or `PYTHONPATH` is needed. `malzeit.cmd` tries `py -3` first and falls back to
`python`, since the Python launcher is the usual way Python is found on Windows. The server
looks for the built app at `web/dist` next to `server/`; an `--app-dir` option overrides it,
which the release zip can use later.

### Server: `http.server` with a restricted handler

`ThreadingHTTPServer` with a subclass of `SimpleHTTPRequestHandler` bound to the app folder
(its `directory` argument). The base class already maps request paths into that folder and
strips `..`; the subclass adds what the spec needs on top:

- directory listings are turned off (a folder without `index.html` answers 404);
- after mapping, the real path is checked to lie inside the app folder, which also covers
  symlinks;
- content types are set explicitly for `.js`, `.mjs`, `.css`, `.svg`, `.json`, `.wasm` and
  `.woff2`. On Windows, Python reads content types from the registry, where `.js` is
  sometimes `text/plain`; browsers refuse to run module scripts served that way.
- `index.html` is sent with `Cache-Control: no-cache`; Vite's hashed files under `assets/`
  with a long cache time.

Requests are logged in one short line each instead of the base class's format.

Binding: `allow_reuse_address` is off on Windows. There, `SO_REUSEADDR` lets a second process
bind a port that is already in use without an error, and the "port already in use" scenario
would silently fail. On Linux and macOS it stays on, so a restart does not wait for old
connections to time out.

The addresses to print come from `socket.getaddrinfo(socket.gethostname(), None)`, IPv4
only, without loopback. A UDP socket "connected" to a private address adds the address of the
interface with the default route; connecting a UDP socket sends no packet, so this does not
break ADR-6HK9Y204.

Alternative considered: `asyncio` with a hand-written HTTP layer. It would suit the long-lived
connections that Server-Sent Events need later (ADR-6HK9Y7A7), but it is far more code for
serving files. A thread per connection is fine for a team, and `ThreadingHTTPServer` can hold
an SSE stream open per thread when that change comes.

### Rendering with the Canvas 2D API

The engine draws on HTML canvases with the 2D context. This is a lasting choice, so it gets a
record in this pull request.

Alternatives considered:

- SVG elements in the DOM: each stroke an element, so hit testing and SVG export come almost
  for free. But panning and zooming a board with thousands of strokes means updating or
  re-laying out thousands of DOM nodes, and the browser decides when they are painted, which
  makes input lag harder to control.
- WebGL: fastest for huge boards, but drawing smooth wide lines with round joins is a project
  of its own. Nothing in the first version needs that speed.

Canvas 2D gives full control over when and what is drawn, draws Bézier curves with round caps
and joins directly, and is fast enough to redraw a few thousand strokes per frame.

Two canvases are stacked: the scene (all finished strokes) and a live layer on top (the stroke
being drawn). While drawing, only the live layer is redrawn, so a long stroke does not make
the whole scene redraw on every mouse event. On release the stroke moves into the scene. Both
are sized to the device pixel ratio. The live layer's context is created with
`desynchronized: true` where the browser supports it, which lowers the delay between drawing
and the screen.

### Camera

The view is `{x, y, zoom}`: a canvas point `p` appears on screen at `(p - (x, y)) * zoom`.
Zooming at a screen point `s` keeps the canvas point under `s` fixed by solving for the new
`(x, y)`. Wheel input is turned into a zoom factor `exp(-deltaY * k)`, with `deltaY` in pixels
(line and page deltas are converted first), so mice with notches and smooth-scrolling wheels
behave alike. The zoom is clamped to 0.1 to 8.

The camera is a small pure module (no DOM), which makes the scenarios of
`canvas-navigation` unit tests.

### Input

Pointer Events throughout. On `pointerdown` the canvas captures the pointer, so a stroke goes
on when the pointer leaves the window. Points come from `getCoalescedEvents()` where the
browser offers it; that recovers the mouse positions the browser merged into one event, and
fast strokes get noticeably rounder. Drawing happens in `requestAnimationFrame`, at most once
per frame.

Middle button drag pans; so does a left drag while the space bar is held. The keyboard state
is read from `keydown`/`keyup` on the window, and space is ignored while focus is in a text
field of the UI.

### Smoothing

Two steps, both cheap enough to run on every point:

1. Stabilising the input: each new point pulls a "pen tip" towards the pointer by a share of
   the distance (an exponential moving average, strength between 0 and 1). This removes the
   jitter of a mouse hand. On release the raw last point is added, so the stroke ends where
   the pointer is. Points closer than a minimum distance in screen pixels to the previous one
   are dropped.
2. Drawing the curve: quadratic Bézier segments from midpoint to midpoint of consecutive
   points, with the points as control points. Neighbouring segments share their tangent at
   each midpoint, so the curve has no corners, which is what the `freehand-drawing` spec asks
   for.

A stroke stores the stabilised points in canvas coordinates; the curve is rebuilt from them
when drawing. The settings (strength, minimum distance, width) are one object the engine
takes, with defaults found by trying.

Alternative considered: `perfect-freehand`, which turns points into an outline of varying
width. It is made for pressure and speed, which a mouse does not give, and its output is a
polygon instead of a line through points, which makes later hit testing and shape
recognition harder. Chaikin's corner cutting and Catmull-Rom splines would also work; the
midpoint quadratic is the simplest that meets the spec.

### Board model

```ts
type Stroke = { id: string; type: "stroke"; points: number[]; width: number; color: string };
```

`points` is a flat list `x0, y0, x1, y1, ...` in canvas units. The `.malzeit` file format
later starts from this shape (ADR-6HK9Y5RS). IDs come from `crypto.getRandomValues`, not
`crypto.randomUUID`: when a colleague opens the app over plain HTTP at a network address, the
page is not a secure context, and `randomUUID` does not exist there.

### Engine and UI boundary

`web/src/engine/` exports one factory, `createEngine(container, options)`, returning an object
with methods (`setSettings`, `resetZoom`, `destroy`) and a subscription for view changes
(`onViewChange`). The Svelte components call that API and render the zoom display and the
tuning panel. A unit test fails if any file under `web/src/engine/` imports Svelte or a file
under `web/src/ui/`, which keeps ADR-6HK9Y68F true without a lint setup.

### Tuning panel

Shown when the page's address has `?tune`. Sliders for smoothing strength, minimum point
distance and stroke width; values are kept in `localStorage`, so they survive a reload while
trying. It is a Svelte component and only calls `setSettings`.

### Tests and CI

- Python: `unittest` from the standard library, so the tests need no `pip install` either.
  They start the server on a free port in a thread and check the `server` spec's scenarios
  with `urllib` and sockets.
- Web: Vitest for the camera, the smoothing and the boundary test; `svelte-check` for types.
- CI gets a Python job on 3.9 and on the newest Python, so the minimum version stays true,
  and a web job with `npm ci`, `svelte-check`, `vitest run` and `vite build` on Node 22.
- Versions at the time of writing: Vite 8.4, Svelte 5.61, `@sveltejs/vite-plugin-svelte` 7.3,
  Vitest 5.1, TypeScript 6.0. Vitest 5 needs Node 22.12 or later. TypeScript 7.1 is out, but
  `svelte-check` supports it only experimentally and needs an extra content-mapper package
  before it checks `.svelte` files at all; Vite's own Svelte template also stays on 6.0.
  Move to 7 when `svelte-check` supports it fully.

## Risks / Trade-offs

- [A mouse wheel and a touchpad send the same wheel events, so two-finger scrolling on a
  touchpad zooms instead of panning] → Accepted for now, as most users draw with a mouse.
  Revisit after trying it.
- [The default smoothing feels wrong] → The tuning panel exists for exactly this; the
  settings found go into the spec once they feel right, per the project's OpenSpec rules.
- [Company firewalls block port 8080 or connections between laptops] → `--port` lets users
  try another port. Whether a colleague can open the app at all is the test this slice
  enables; the answer goes into `docs/vision.md`.
- [Python 3.9 is assumed as the minimum without knowing the work machines' version] → CI
  tests on 3.9. If the work machines have older Python, the spec changes before the first
  release.
- [The page is not a secure context over plain HTTP at a network address, so some browser
  APIs are missing (`crypto.randomUUID`, parts of the clipboard API)] → Use APIs that work
  without a secure context; keep this in mind for clipboard paste later.

## Open Questions

- Default smoothing settings: found by trying the tuning panel.
- Whether panning with the right mouse button should be added: decided after trying middle
  button and space.
