# Proposal

## Why

Sketching is quick, but drawing a diagram of existing code, tidying up a sketch or turning notes into a list
takes time in a call. A prototype (issue #163, branch `claude-in-room`) let Claude Code join a room and do this on
the shared board while everyone watched. Stefan tried it on real boards and wants it in 0.11.0.

## What Changes

- A command-line tool with which a coding agent joins a room as a participant, reads the board, and adds,
  changes and removes objects. It runs on the user's machine and needs nothing but Python 3.
- Its changes are checked before they are sent, are made whole or not at all, and can be taken back one by one.
- The agent's name always ends in "(AI)", so everyone in the room can tell.
- A skill for Claude Code that explains the tool and the objects. Other agents can use the tool too.
- Tool and skill are one folder in the release zip, which a user copies into their agent's folder for skills.
- The app, the server, the room's messages and the file format do not change.

Not in this change: a prompt on the board, screenshots, MCP, new pictures, and sharing what somebody has
selected. What malzeit itself lacked when Claude rebuilt a deployment pipeline diagram has issues of its own:
#275 to #280, and a comment on #81 about icons.

## Capabilities

### New Capabilities

- `room-agent`: how a coding agent joins a room, what it can read and change, how its changes are checked and
  taken back, and how people recognise it.

### Modified Capabilities

None. `rooms`, `room-server` and `shared-board` already allow a participant that is not a browser, and the agent
keeps to their rules.

## Impact

- New: `agent/malzeit-room/` (the tool, its list of what objects can hold, the skill), `agent/tests/`, and
  `testdata/objects/` with cases that the app and the tool both run.
- `dev/package.py`, `dev/verify.py`, `dev/check_scenarios.py`, `.github/workflows/check.yml`: the folder is packed,
  linted and tested.
- `README.md`, `docs/vision.md`, `docs/missing-features.md`, `CLAUDE.md`, and new decision records.
- Every later change of what an object can hold (#213, #214, #264 and #275 in 0.11.0 alone) also updates the tool's list; a
  test fails until it does.
- Privacy: what the agent reads goes to the company that runs its model. malzeit itself still contacts nobody
  (ADR-6HK9Y204).
