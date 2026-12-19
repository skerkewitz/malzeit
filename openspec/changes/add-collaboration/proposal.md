# Proposal

## Why

malzeit is for sketching during calls, but so far only the person at the keyboard can draw;
colleagues see the board through a shared screen at best. The owner wants a whole team, eight
people in a typical call, to draw on one board at the same time and to see where everyone
points, like a laser pointer in a presentation.

## What Changes

- A Share button turns the current board into a room: the board moves to the server, the
  address gets the room's random UUID, and a dialog shows the link to send, with the network
  addresses colleagues can reach. Whoever shares or opens a room link types a screen name
  first; the browser remembers it.
- **BREAKING (hard constraint):** everyone in a room draws at the same time. This replaces "one
  driver at a time, the others watch" (ADR-6HK9Y421) with a new decision record. Every change
  goes through the server, which puts all changes in one order; when two people change the
  same property of the same object, the change that reaches the server last wins, and a
  deleted object stays deleted. Changes and drawing in progress (a stroke being drawn, a note
  being dragged) show to everyone as they happen.
- Undo and redo take back only the user's own changes, also when those changes touched other
  people's objects (erasing a colleague's stroke, moving their note). A step whose object
  someone else has deleted meanwhile does nothing for that object.
- Everyone's pointer shows on everyone's board, in that person's colour and with their name.
  A row of the people in the room sits at the top right of the board; clicking a person
  follows them: the view pans and zooms with theirs, so the board shows what they see, until
  the user moves the view or clicks again.
- Rooms live in the server's memory: they end when the server stops. Every participant can
  save the board to a file as before. The browser keeps a copy of each room's board apart from
  the user's own board; when a room link no longer works, malzeit offers to start a new room
  from that copy. A Leave button goes back to the user's own board.
- Opening a file in a room replaces the board for everyone, after asking; the opener can undo
  it.
- The server gets a small JSON interface for rooms: create a room, a stream of events per
  participant (Server-Sent Events), and POST for changes and pointer positions
  (ADR-6HK9Y7A7). It stays within the standard library.
- Two new decision records: everyone draws at once with the server's order deciding
  (supersedes ADR-6HK9Y421), and a room's board lives in the server's memory with copies in the
  browsers (amends ADR-6HKP79KV). CLAUDE.md, `openspec/config.yaml`, `docs/vision.md` and the
  README change with them.

## Capabilities

### New Capabilities

- `rooms`: sharing a board as a room, joining by link with a screen name, the row of people
  in the room, leaving, and what happens when a room is gone.
- `shared-board`: everyone in a room changing the board at the same time: changes and work in
  progress reaching everyone, and which change wins when two meet.
- `presence`: everyone's pointer as a named laser pointer, and following another person's
  view.

### Modified Capabilities

- `undo-history`: in a room, undo and redo touch only the user's own changes and skip objects
  that are gone; opening a file in a room is a change that can be undone.
- `board-storage`: in a room, the browser keeps the room's board apart from the user's own
  board and does not overwrite it.
- `board-files`: opening a file in a room replaces the board for everyone, after asking.
- `server`: the server serves room links, keeps rooms in memory and offers the room interface.

## Impact

- `server/malzeit_server/`: rooms in memory with a lock, the room interface (create, events,
  messages), the room page route, limits on message and board size; Python 3.9, standard
  library only. New tests in `server/tests/`.
- `web/src/engine/`: changes as messages (patches per property), applying remote changes,
  per-user undo with inverse steps, other people's work in progress and pointers drawn on the
  live layer, following a view. The engine stays free of Svelte and of the transport.
- `web/src/ui/` (or a new `web/src/room/`): the transport (EventSource and fetch behind one
  interface), the room session, the Share, name and room-gone dialogs, the row of people.
- `web/tests/`, `web/e2e/`: unit tests for patches, ordering and undo; browser tests with
  several pages in one room.
- Docs: CLAUDE.md and `openspec/config.yaml` (hard constraint), `docs/vision.md` (first
  version and answered open questions), README, `docs/ADR.md` and two new records.
- The `.malzeit` file format does not change.
