# Proposal

## Why

Somebody who gets a link to a board often opens it on a phone. There malzeit looks broken: the inspector covers
more than half of the screen, the toolbar is cut off, a finger draws where one wants to move, and two fingers do not zoom (issue #86).
Drawing on a phone is not the aim. Looking at a board there has to work.

## What Changes

- **BREAKING**: a finger moves the view and nothing else. One finger pans, two fingers zoom and pan. A finger no
  longer draws, selects or opens anything on the board, on any device.
- On a device whose main input is a finger, the page becomes a viewing page: the board over the whole window, its
  name and the zoom. The toolbar, the inspector, the menu, the quick bar, undo and the switches are not there, and
  nothing on the board can be changed, also not with a pen, a keyboard or by pasting.
- A notebook with a touchscreen keeps the whole page. The mouse, the touchpad and a pen work there as before, and a finger moves the view.
- The file format, the messages of a room and the server do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `canvas-navigation`: "Move the view with fingers" and "Fingers do not change the board" are new.
- `page-layout`: "The viewing page" and "The viewing page does not change the board" are new; "The controls around the board" names it as the exception.

## Impact

- `web/src/engine/engine.ts` (presses, keys), `web/src/engine/camera.ts` (the maths of two fingers), `web/src/engine/boardClipboard.ts`.
- `web/src/ui/App.svelte`, and a new component for the viewing page.
- `README.md`, `docs/ui-philosophy.md`, `docs/missing-features.md`, `docs/vision.md`, and a new decision record.
