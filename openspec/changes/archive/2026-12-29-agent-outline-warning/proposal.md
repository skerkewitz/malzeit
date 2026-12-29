# Proposal

## Why

Without a fill and a text, None as the outline of a shape does not count, and the shape has a solid line (ADR-6J3V3P0S). The agent's tool says
nothing about it, so an agent notices it only in a picture, and never while nobody has the room open. In a mockup the unselected buttons of a
segmented control looked pressed for this reason (issue #525).

## What Changes

- A change, tried or made, warns of a shape or a frame that is drawn with a line although its outline is None, and says what to do.
- It warns as shortly of a shadow and a gradient that are not drawn for want of a fill, in the same warning where both are so.
- What was like that before the change is not told again.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `room-agent`: a further warning, and a label with a shadow is warned of once, when it gets the shadow.

## Impact

- `agent/malzeit-room/advice.py`, `agent/malzeit-room/SKILL.md`, `agent/tests/`.
- When None counts stays as it is. No change of the file format, of the browser app or of the server.
