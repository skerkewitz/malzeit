# Proposal

## Why

The agent's tool warns that two labels partly cover each other when only the empty parts of their boxes do (issue #505). A
label is a shape with neither a fill nor an outline, and its box is larger than its words. Of ten warnings about a large
mock-up nearly all were of this kind, and an agent that reads many of them passes over the ones that count.

## What Changes

- A shape with neither a fill nor an outline counts with the area of its words, where the tool warns of objects that partly
  cover each other and of objects that run out of their frame.
- Words that really overlap, or lie across the edge of another object, are warned of as before.
- When such a shape gets a fill or an outline, what it covers then is new and is told.

No new property, command or key, no new version of the file format.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `room-agent`: "Labels count where their words are" is new.

## Impact

- `agent/malzeit-room/advice.py` and `SKILL.md`. Nothing changes in the app or the server.
