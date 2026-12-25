# Proposal

## Why

The highlighter is for marking text, but offers the pen's widths (issue #491). Nearly all of them are thinner than a line of text, the
widest stop is 24, and a typed width ends at 50, while a line of the largest text size is 120 high.

## What Changes

- The highlighter's width has stops of its own: 16, 20, 24, 30, 45, 60, 80 and 120. They include the height of a line in each of the five text sizes.
- Marks can be 0.5 to 200 wide, typed or scaled. The pen, shapes and connectors keep their stops and 0.5 to 50.
- A new highlighter starts at 30, the height of a line in the usual text size, and so does a mark from the agent's tool.
- Selected marks alone get the highlighter's stops. With anything else selected too, the ordinary ones show.
- The line on the width button tells the highlighter's stops apart.
- A step of the wheel or the keys away from the stops leaves a width beyond them as it is. Until now it jumped back to the last stop.

No key changes. Marks in existing files keep their width, and the file format stays as it is, since it takes any width above 0.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `highlighter`: "Widths for marks" is new; "Colours for marks" changes.
- `drawing-style`: "Steps beyond the stops" is new; "Line widths" and "The width control" change.
- `quick-bar`: "The line on the width button" is new.
- `room-agent`: "Marks from the tool" changes.

## Impact

- `web/src/engine/style.ts` and the lengths of strokes, the width control and its button in `web/src/ui/`.
- `agent/malzeit-room/`, `docs/` and one decision record.
