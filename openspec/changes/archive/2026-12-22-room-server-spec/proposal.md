# Proposal

## Why

`server` has 37 requirements, the most of all specs, and its purpose speaks only of starting the
program and serving the app. More than half of it is about something else: rooms in memory, the checks of
their messages, their limits, versions, expiry, pictures and short links (issue #239).

**No behaviour changes.** Every requirement removed from `server` is in `room-server` under the same
name, with its scenarios.

## What Changes

- A new capability `room-server` holds the 21 requirements about what the server does with rooms.
- `server` keeps starting and stopping, the addresses, serving the app, which requests and connections
  the server accepts, the policy for the page, the build, the info page and the options for short links.
  Three of these stood among the rooms' requirements and stay, as they hold for every request.
- `rooms`, `shared-board` and `images` point to `room-server` where they pointed to a requirement
  that moved.

## Capabilities

### New Capabilities

- `room-server`: what the server holds of a room, what it checks and limits, and when a room goes.

### Modified Capabilities

- `server`: the requirements about rooms move out.
- `rooms`, `shared-board`, `images`: references only.

## Impact

`dev/check_scenarios.py` counts the scenarios of `room-server` as proven by the server's tests, as
those of `server`. Comments in the code that cite a moved requirement name the new spec. No code that
runs in the server or the page changes.
