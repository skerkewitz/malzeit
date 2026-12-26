# Proposal

## Why

Zen Mode is for showing a board in a call, and there one wants to circle things. The laser pointer is the one tool that works in it
(ADR-6J41JTXY), but it had to be switched on with `K` first, and nothing on the page says so (issue #533).

## What Changes

- Zen Mode begins with the laser pointer on, whatever tool was active before. A drag with the left button draws a trail and no longer moves the view.
- `K` switches between the laser pointer and panning with the left button. This is not remembered for the next time. `K` is the key of the
  laser pointer in `web/src/engine/keys.ts` already, and has no other command in Zen Mode.
- Escape without a drag leaves Zen Mode at once. Until now the first one only switched the laser pointer off.
- The wheel, Space and the middle button move the view, Ctrl+click opens a link, and the button leaves Zen Mode, all as before.
- The viewing page stays as it is.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `laser-pointer`: the laser pointer in Zen Mode, and before and after it.
- `page-layout`: what a drag does in Zen Mode.
- `giving-up`: the order in which things end, and giving up panning in Zen Mode.
- `formatted-text`: only a drag with Ctrl that starts on a link pans in Zen Mode.

## Impact

- `web/src/engine/engine.ts` and `web/src/ui/App.svelte`.
- The guide's page `explain.md` and `docs/ui-philosophy.md`.
- No change of the file format, of what is sent to a room or of the agent's tool.
