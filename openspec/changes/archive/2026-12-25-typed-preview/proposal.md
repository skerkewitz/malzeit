# Proposal

## Why

A number typed into a field of the inspector changes nothing on the board until the field is left. To find the right value
one has to type, leave the field, look, and go back (issue #496).

## What Changes

- While a number is typed, the board shows the objects as leaving the field would make them.
- Leaving the field or Enter makes it one change, as before. Escape drops the number, and the board goes back.
- It holds for every number field of the inspector, and for the same controls in the quick bar and the Grids popover.
- Escape in the width or text size control of the quick bar drops a half-typed number. Until now it took it.
- In a room only the person who types sees it until it is a change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `inspector`: what the board shows while a number is typed, and what Escape takes back.
- `quick-bar`: Escape in a control with a half-typed number.

## Impact

- `web/src/ui/typedField.ts` and every control with a number field.
- `web/src/engine/engine.ts`: a preview of a place, a size or an angle, and previews that follow a change of the board.
- No change of keys, of the file format, of what is sent to a room or of the agent's tool.
