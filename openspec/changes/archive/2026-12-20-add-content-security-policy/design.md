# Design

## Context

See proposal.md for why. The server is `http.server` with one handler class; every answer,
error pages included, passes through `AppHandler.end_headers`, which already sets
`Cache-Control`. The build's `index.html` loads one module script and one stylesheet from
`/assets/`, with no inline script.

## Goals / Non-Goals

**Goals:**

- The tightest policy under which everything malzeit does keeps working.
- A breach of the policy fails a browser test, wherever it happens.

**Non-Goals:**

- `frame-ancestors`, or any other rule about who may put malzeit into a frame. Whether malzeit
  may be embedded in another tool is a product question of its own.
- A policy for `npm run dev`.

## Decisions

### Find the policy by running under the strictest one

The first try was `default-src 'self'; img-src 'self' data:` with nothing allowed inline, and
the whole browser suite ran under it with a listener for `securitypolicyviolation`. The app
broke nothing: Svelte sets styles through `style:` directives, which go through the style
object; Mermaid's drawing in the page raised no breach; nothing loads fonts, workers or
frames; Mermaid's drawings, pictures, the empty icon and the eraser's cursor are `data:`
URLs; the download of a file is a `blob:` link, which the policy does not govern. So
`'unsafe-inline'` and `'unsafe-eval'` stay out for styles too, and `blob:` stays out of
`img-src`. `object-src 'none'`, `base-uri 'none'` and `form-action 'none'` close what
`default-src` does not cover; the app has no plugins, no `<base>` and no forms that submit.

### A header on every answer

The policy goes into `end_headers`, so the page, a room link, an error page and an SVG
picture all carry it. A `<meta>` tag in `index.html` would also bind `npm run dev`, whose
Vite client puts styles inline, and would not cover error pages.

### The tests

The fixtures of `e2e/fixtures.ts` and `e2e/room.ts` add an init script that logs each breach
as a console error, which already fails a test, and keeps it in `window.malzeitViolations`.
Three helpers had to change, none of them the app's code:

- `pastePicture` and `dropPictures` in `pictures.ts`, and the IndexedDB helper of
  `images.spec.ts`, ran a function given as text through `eval` inside the page, which the
  policy refuses once that code has awaited something. The function text now goes to
  `page.evaluate` as a string once, which defines it on `globalThis`.
- Three export tests put the exported SVG into the app's page to measure its text. Its
  `style="white-space: pre"` attributes are refused there; they now measure in an empty page
  beside the app's, as the file would be opened on its own.

## Risks / Trade-offs

- A library added later may need inline styles or `eval` → the browser tests fail on its
  first use, and the policy changes only in a new record (ADR-6HR8ZMTT).
- A reverse proxy that adds its own policy → the browser enforces both; the stricter wins.
