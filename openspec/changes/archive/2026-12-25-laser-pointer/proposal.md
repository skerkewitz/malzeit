# Proposal

## Why

In a room the others see one's pointer only as a dot. To show what is meant, people circle or underline it with the pen, and
then have to erase the circle (issue #408).

## What Changes

- A laser pointer in the toolbar, right after the eraser, with the key `K` on the board. `web/src/engine/keys.ts` has no other command for `K` there.
- A drag draws a trail that fades by itself. It is never on the board: not saved, exported, copied or undone.
- Everyone in the room sees it, in the colour of the person who draws it.
- `K` also works in Zen Mode, where the left button then draws the trail in place of panning.
- The server takes the trail with the pointer, within limits, and passes it on without keeping it.

## Capabilities

### New Capabilities

- `laser-pointer`: the tool, how long a trail stays, what it is not part of, how the others see it, and the laser pointer in Zen Mode.

### Modified Capabilities

- `tool-selection`: the button, the key, and that the laser pointer stays active.
- `page-layout`: what `K` does in Zen Mode, which stays read-only.
- `giving-up`: the place of the laser pointer in Zen Mode in the order of Escape.
- `room-server`: limits on the trail in one message.

## Impact

The engine (a tool, the trails on the live layer), the room's session, the server's check of a presence, the shared cases
of room messages, the toolbar, and the documents. The file format does not change, as a trail is no object; nor does the agent's tool.
