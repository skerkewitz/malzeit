# Design

## Context

The board is a list of objects in drawing order inside `Board` (`web/src/engine/board.ts`),
changed only through operations (`add`, `remove`, `update` with whole objects before and after,
`batch`). Tools commit or record operations; drags change `board.objects` in place while they
run and record one operation at the end; connector follow-ups join the operation that moved
their target. Undo and redo are two stacks of these operations. `App.svelte` stores the board
in `localStorage`, opens and saves files and holds the dialogs.

The server (`server/malzeit_server/`) is a `ThreadingHTTPServer` that serves the built app and
nothing else. It must stay on Python 3.9's standard library (ADR-6HK9Y1XX), and live traffic
is Server-Sent Events plus POST behind a transport interface (ADR-6HK9Y7A7).

How Figma, Excalidraw, tldraw and Liveblocks handle shared editing was looked at before this
design: the server orders changes, a property's last value wins, deletion wins, each person
undoes only their own steps, and an undo step for an object that is gone does nothing.

## Goals / Non-Goals

**Goals:**

- One code path for the board inside and outside a room: outside a room, the same changes and
  the same per-person undo run without a server.
- The engine stays free of the transport and of Svelte; a room module between engine and
  transport does the sending and receiving.
- Eight people drawing at once on the server of a laptop.

**Non-Goals:**

- Keeping rooms across server restarts, access control beyond the unguessable link, limits on
  how many people join.
- Locking objects, showing other people's selections, chat.
- WebSocket; SSE and POST stay (ADR-6HK9Y7A7).
- Working offline for longer than a short drop.

## Decisions

### Changes as patches, ordered by the server

A change leaving a browser is a list of patches, not whole objects:

```
{ add: object, index }        a new object at a place in the drawing order
{ remove: id }                an object deleted
{ set: id, props: {...} }     the properties that changed, with their new values
```

`update` operations become `set` patches holding only the properties that differ between
before and after, so a move and a recolour of the same note are two patches on different
properties. An object's place and size (`x`, `y`, `w`, `h`, a line's ends and their bindings,
a stroke's points) count as one property: a `set` that changes any of them carries all of
them, so two people dragging the same note leave it where one of them put it, never at the
`x` of one and the `y` of the other. A change gets an id (the client's random id and a counter) and is sent in a batch
with the client's other messages every few tens of milliseconds.

The server applies changes one at a time under the room's lock, in the order they arrive,
gives each a sequence number and sends it to everyone in the room, the sender included. A
`set` on a missing object, and an `add` of an id that exists, are dropped. The sequence is the
room's one order: every browser applies changes in it, so a property ends with the value put
last, and a deleted object stays deleted (spec "When two changes meet").

Alternative considered: whole-object updates. Simpler, but a move would undo a concurrent
recolour. CRDTs: they solve ordering without a server, which malzeit has anyway.

### Confirmed board and pending changes

Each browser keeps two things: the confirmed board, which is the server's board as of the
last sequence number received, and its own pending changes, sent but not yet echoed. The board
on screen is the confirmed board with the pending changes applied on top. When a change
arrives from the server, the browser applies it to the confirmed board, drops it from the
pending list if it is its own echo, and applies the rest of the pending list again. A user's
own changes show at once, never flicker back while in flight, and end exactly as the server
ordered them. tldraw's sync calls this rebasing; Figma's rule of ignoring server values for
properties with unacknowledged local changes is the same thing for one property.

Applying again is cheap at whiteboard sizes: the pending list is a few batches long, and a
board has hundreds to a few thousand objects. Changes that arrive in one animation frame are
applied together.

Outside a room nothing is pending: changes are confirmed as soon as they are made.

### Per-person undo with inverse patches

The undo stack holds, per step, the patches that take the step back, computed when the step is
made: for an `add`, a `remove`; for a `remove`, an `add` with the object and its index; for a
`set`, a `set` with the previous values of exactly the properties the step changed. Undoing
turns the step into a change like any other and sends it. Before it does, it drops the parts
whose object is gone (a `set` or `remove` on a missing id) or that would add an id that exists;
a step that ends up empty does nothing, as Figma and Google Slides do.

The redo entry is computed when undoing, from the values on the board at that moment, so that
undoing and redoing back leaves the board as it was (Figma's rule), whatever others did in
between. Others' changes never touch the stacks, so they do not end the user's redo (spec
"Undo in a room"). Opening a file in a room is one step: removing every object and adding the
file's.

`Board` keeps the drawing order and the stacks; `invertOp` gives way to a function that
computes the inverse patches from an operation and the board before it.

### Work in progress

What a person is doing before the change is recorded travels as a separate, unordered
message, replaced each time it is sent: objects that do not exist yet (a stroke being drawn,
a shape being dragged out), objects drawn in place of existing ones (being moved, resized or
having an end dragged) and ids hidden (being erased). The others draw it on their live layer
over the board, and drop it when that person's change arrives, when they send an empty one,
or when they leave. It never enters the confirmed board or any history.

A deleted object that someone has in their work in progress ends that person's gesture and
closes their text field (spec "When two changes meet"). Texts and notes being written are not
sent until finished.

### How often things are sent

A prototype (task 1) settled the timing: the owner tried pointers and work in progress sent
every 16, 33, 50, 100 and 200 ms, with and without an extra simulated delay, in several
browsers on one machine and with up to seven simulated people drawing. Every 33 ms for both,
with the others' pointers smoothed, felt right. The constants:

- Work in progress and the pointer are each sent at most every 33 ms, and only when they
  changed.
- A finished change is sent at once, in the next batch.
- Each browser has at most one POST in flight; what comes meanwhile waits for the next batch,
  so a browser's messages reach the server in the order they were made.
- A pointer moves towards its latest position on every frame, by `1 - exp(-dt / 16 ms)` of
  the remaining way, so it glides between updates instead of jumping.
- The server turns off Nagle's algorithm on its connections (`TCP_NODELAY`). Otherwise small
  event writes can wait for the browser's delayed acknowledgement, 40 ms on Linux and up to
  200 ms on Windows.

With seven simulated people drawing and pointing, a browser received about 18 kB/s and the
server sent about 53 kB/s; a change came back to its sender in about 6 ms on one machine. It
was not tried across a network.

### Presence: pointers and views

Each browser sends, at most every 33 ms and only when it changed, its
pointer in board coordinates (or none when the pointer is off the board) and its visible area
in board coordinates. The others draw each pointer on the live layer as a dot in the person's
colour with the name beside it, in screen space, so it keeps its size at every zoom.

Following fits the followed person's visible area into the follower's canvas, centred, with
the zoom that shows all of it, and sets the view whenever a new area arrives. The engine
reports view changes that come from the user's own pan or zoom, and the room module stops
following on them.

### The room module and the transport

`web/src/room/` holds plain TypeScript outside the engine:

- `transport.ts`: the interface (`send`, `onMessage`, `onState`) and `SseTransport`, which
  opens an `EventSource` on the room's event stream and posts batches with `fetch`. A
  switch to WebSocket replaces this file.
- `session.ts`: joins a room, keeps the confirmed board and pending list, turns the engine's
  changes into patches, applies remote ones through the engine, sends work in progress and
  presence, and follows.

The engine gains a small API for this: a listener for its own changes (with patches), a way to
apply remote changes and work in progress, a listener for user view changes, and the drawing
of other people's pointers and work in progress. It still knows nothing of rooms or HTTP.

Messages are JSON objects with a `type`. From the browser: `change`, `progress`, `presence`.
From the server: `welcome` (the room's board, sequence number, the people, the client's own
colour), `change` (with `seq` and `from`), `progress`, `presence`, `joined`, `left`.

### The server

- `server/malzeit_server/rooms.py`: rooms in a dictionary keyed by UUID, each with its objects
  (as JSON dictionaries, in order), its sequence number, the change ids it has applied per
  client, and its people with a queue of events each. One lock per room.
- Routes in the handler: `GET /r/<uuid>` returns the app's page; `POST /api/rooms` creates a
  room from a board; `GET /api/rooms/<uuid>/events?client=…&name=…` is the event stream, 404
  for a room that does not exist; `POST /api/rooms/<uuid>/messages` takes a batch; `GET
  /api/addresses` returns the links for colleagues that the server prints at start.
- The event stream starts with `welcome` and then writes events from the person's queue, with
  a comment line every 15 seconds so that proxies keep it open. A person counts as gone when
  their stream has been closed for ten seconds, so a reconnect after a short drop keeps the
  colour and does not show as leaving and joining.
- The server checks shape, not meaning: a batch is a JSON object with a client id and a list of
  messages of known types; objects are dictionaries with a string `id`. Each browser checks
  objects it receives with the file format's check before drawing them, as it does for files.
  Limits: 4 MB per request, 20 MB of JSON per board; both are far above a drawn board.
- Change ids already applied are ignored, so a browser can send its pending changes again
  after reconnecting without doubling them.

### Joining, sharing, leaving and storage

- Share posts the board to `POST /api/rooms`, then moves the page to `/r/<uuid>` with
  `history.pushState` and joins. Opening a room link asks for the name in a dialog, then joins.
  The name is kept in `localStorage` under `malzeit.name`.
- The link dialog asks `GET /api/addresses` and shows one link per address when the page's host
  is `localhost` or `127.0.0.1`, else the page's own origin.
- A room's board is kept in `localStorage` under `malzeit.room.<uuid>`, next to the user's own
  board under its existing key, which a room never writes. Leave goes to `/` and loads the own
  board. When the event stream answers 404, the room-gone dialog offers to share the kept copy.
- The row of people is a Svelte component over the board at the top right, left of the
  inspector; the Share button becomes Leave and a link button while in a room.

### Two decision records

- Everyone in a room draws at the same time; the server orders all changes, the last value of
  a property wins, deletion wins, and each person undoes only their own changes. Supersedes
  ADR-6HK9Y421.
- A room's board lives in the server's memory while the server runs; browsers keep copies, and
  rooms end with the server. Amends ADR-6HKP79KV, which left this open.

## Risks / Trade-offs

- [Latency: how often batches, work in progress and pointers are sent decides how live
  drawing feels] → settled with a prototype on one machine (see "How often things are sent");
  across a network it is untried, so the intervals are constants in one place.
- [Eight people sending pointers and strokes means the server sends each event to eight
  streams, hundreds of events a second] → batches are combined per sender and frame; the
  server writes each event once per queue; checked with eight browser pages in a test.
- [SSE needs one open connection per person; browsers allow six HTTP/1.1 connections per host,
  so more than about five tabs of the same browser on one server would stall] → one tab per
  person is the normal case; noted in the README. ADR-6HK9Y7A7 expected a switch to WebSocket
  once everyone draws; it stays a later change.
- [Rebasing pending changes on every incoming change costs time on large boards] → changes are
  applied per animation frame, not per message; measured on a board of 2000 objects.
- [Drawing order with concurrent adds: two objects added at once land in the server's order,
  which may differ for a moment from what the sender saw] → the sender's board takes the
  server's order when the echo arrives.
- [Per-person undo can surprise: undoing a move puts a note back even if a colleague has since
  drawn an arrow to its new place] → the same as Figma and Miro; connector ends follow, as they
  do for any move.
- [The link is the only key, readable on plain HTTP] → as ADR-6HK9Y3J5 accepts.

## Migration Plan

Nothing to migrate: files and the own board's storage are unchanged, and a room only exists
while the server runs. Rolling back removes rooms; boards saved to files stay readable.
