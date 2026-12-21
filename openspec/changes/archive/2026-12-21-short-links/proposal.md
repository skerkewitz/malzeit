# Proposal

## Why

On a public demo server the room link is too long to type or read out in a call: a long host name
and a UUID (issue #113). A short link from is.gd solves that, but it sends the room link to an
outside service, which must stay impossible on a server at work.

## What Changes

- The server gets the options `--allow-short-links` and `--unsafe`, both off. The first is accepted
  only together with the second; without it the server does not start and says why.
- With both, the server fetches one short link per room from is.gd when a page in the room asks for
  it, and the page shows it under the room link, in the link dialog and in the inspector.
- Without them nothing changes: the request answers 404, no page sends it, and nothing contacts
  is.gd.
- When is.gd does not answer or refuses, the page shows the room link alone, without an error.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `server`: "No requests to the outside" names the one exception; new requirements "The options for
  short links", "The short link of a room", "When is.gd gives no short link" and "The link a page
  may have shortened".
- `rooms`: new requirements "The short link to send" and "When no short link is asked for".
- `inspector`: "The room link in the inspector" shows the short link too.

## Impact

`server/malzeit_server/` (a new module for the request, the options, the rooms, the handler), the
room session, `App.svelte`, `LinkDialog.svelte` and `Inspector.svelte` in `web/src/`, README,
`docs/ui-philosophy.md`, `docs/vision.md`, `CLAUDE.md`, `openspec/config.yaml`, and a decision
record that amends ADR-6HK9Y204. No new dependency.
