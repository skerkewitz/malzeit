# Proposal

## Why

malzeit makes no requests to external services at run time (ADR-6HK9Y204), but only the browser
tests check it, and only for what they exercise (issue #38). Boards and Mermaid sources come
from files and the clipboard. If the app or a bundled library ever let such content run a
script or load something from another host, nothing in the browser would stop it. A Content
Security Policy makes the browser enforce the rule and adds a second line of defence against
script injection.

## What Changes

- The server sends a `Content-Security-Policy` header with every answer:
  `default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'`.
  The page may load scripts, styles, fonts and workers and connect only to its own origin,
  and show `data:` pictures besides. No inline script or style and no `eval`.
- Every browser test fails on a breach of the policy, and a new browser test goes through a
  room with notes, several kinds of Mermaid diagram, a picture and both exports, and checks
  that the policy blocks a foreign request, an inline script and `eval`.
- Test helpers that ran code in the page through `eval`, or put an exported SVG with style
  attributes into the app's page, are changed to work under the policy.
- A decision record for the policy and what it asks of new code and libraries, and a rule in
  `openspec/config.yaml`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `server`: the server's answers carry a Content Security Policy.

## Impact

- `server/malzeit_server/handler.py`; `server/tests/test_server.py`.
- `web/e2e/`: the fixtures, the picture and export helpers, a new `policy.spec.ts`.
- No change in the app's code: it already fits the policy. `npm run dev` runs without the
  policy, because the Vite dev server does not send the header.
- `docs/ADR.md` with a new record, `openspec/config.yaml`, `web/CLAUDE.md`.
