# Proposal

## Why

Nothing tells which malzeit a server or a tab runs (issue #110). When testing a server, or when a
colleague reports a problem, you cannot tell the build without logging in to the machine.

## What Changes

- The menu gets a last item, "About malzeit", that shows the version of the page and opens the
  info page in a new tab.
- The server answers `/info` with a page that shows its version, commit and build time, the
  settings of its rooms and the fixed limits. Opened from a tab of another build, it shows that
  build too.
- The build stamps version, commit and time into the app and into a file next to it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `page-layout`: "The menu" has About malzeit; new requirement "The version in the menu".
- `server`: new requirements "The build the server runs", "The info page",
  "What the info page keeps to itself" and "The info page tells an old tab".

## Impact

`web/vite.config.ts`, `web/src/ui/build.ts`, `web/src/ui/MainMenu.svelte`, `web/public/info.css`,
`server/malzeit_server/info.py` and its handler, README, `docs/ui-philosophy.md`.
