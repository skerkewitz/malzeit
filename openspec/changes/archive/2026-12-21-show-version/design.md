# Design

## Context

The server runs from a zip without git (ADR-6HK9Y1XX), and a tab keeps the app it loaded.

## Decisions

- **Where the version goes.** Into the menu at the top left, as its last item. It is looked at a
  few times a month, so it gets no place on the board itself (`docs/ui-philosophy.md`).
- **Stamped by Vite, read by the server from `dist/build.json`, shown on a page the server
  renders, and what the page leaves out:** ADR-6HS5H89Y.
- **The style sheet of the page is a file**, since the policy allows no inline style
  (ADR-6HR8ZMTT).
- **The tab's build comes in the address**, so each part is checked against its form and escaped.

## Risks

`npm run dev` has no Python server, so the link shows the app there instead of the page.
