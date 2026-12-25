# Proposal

## Why

Colleagues who get a room link in a call have nowhere to read how malzeit works: the README is on GitHub, and long (issue #459).
There is now a user guide on the web, and somebody with only the link has to find it from the page they are on.

## What Changes

- The main menu gets the item User guide, first among those that explain something. It opens the guide in a new tab.
- malzeit asks the guide's site for nothing before that click, and the click does not tell the site which board or room it came from.

No new key: the item is chosen with the mouse or with the menu's own keys.

## Capabilities

### New Capabilities

None. The guide itself is a document about malzeit and not a part of what it does.

### Modified Capabilities

- `page-layout`: "The menu" names the item, and "The user guide in the menu" is new.

## Impact

- `web/src/ui/MainMenu.svelte`, `web/src/ui/build.ts`, one icon, and `web/e2e/layout.spec.ts`.
- The server, rooms and the file format do not change.
