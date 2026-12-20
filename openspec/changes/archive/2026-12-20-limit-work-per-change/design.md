# Design

## Context

`apply_patches` in `server/malzeit_server/rooms.py` and `applyPatches` in
`web/src/engine/patch.ts` apply the same rules (ADR-6HM0645P) and both search the board array
for each patch. `drawablePatches` in `web/src/room/session.ts` also copies the whole board for
every `set`. The room copies its board and builds a map of it for every change, so even many
small changes in one request cost objects times changes.

## Goals / Non-Goals

**Goals:** a change costs about its number of patches on the server and in the browser; the
rules of applying patches stay the same on both sides; limits that no real board meets.

**Non-Goals:** a limit on the patches of a whole request (the 4 MB request limit stays the
bound there); a new file format; settings for the limits.

## Decisions

- **The numbers.** The board malzeit is measured against holds about 4,000 objects: nine 4K
  screens full of handwriting (ADR-6HPH4XF4). The largest real change touches every object
  once (select all and delete or move, or paste a copy of the whole board), so the patch limit
  equals the object limit. 20,000 is five times the target and above the hundred-screen board
  of 11,500 objects measured there. 10,000 would refuse such a board once a compact file format
  lets it fit into the 20 MB a room holds. The owner chose 20,000 for both.
- **Fixed numbers, checked by the server.** Like the 20 MB board and the 4 MB request, the two
  numbers are constants in the server. The browser checks no number of its own: it applies
  what the server accepted, and its own work is linear in the change. Command-line options
  for the two numbers, with a matching check in the browser, are a later change.
- **Lookups by id with drift.** The server keeps, per room, the ids in drawing order, the
  objects by id, and the position each id had when it was last numbered. An insert or removal
  moves any other object by at most one place, so after d of them an object is within d places
  of its recorded position and only that stretch is searched (`list.index` with bounds). After
  256 such moves all ids are numbered again, which costs about as much as 256 short searches.
  Alternatives: renumbering after every insert or removal is linear in the board again; a
  balanced tree or blocks of slots are faster for boards far past the limit, but are much more
  code to keep the same on both sides. The browser's `IndexedObjects` works the same way.
- **Plan, then commit.** The server works out what a change does (each touched object as it
  ends, and the adds and removals in order) without touching the board, checks the size and
  object limits against that, and only then applies it, so a refused change leaves nothing.
  This replaces the copy of the whole board per change.
- **Whole numbers.** Python reads any whole number exactly; a browser holds whole numbers
  exactly only up to 2^53-1. The check sits next to the one for numbers that are not finite.

## Risks / Trade-offs

- [A change that alternates removals with inserts at an index costs more than one of sets] →
  measured: 8,000 such patches on 8,000 objects take about 0.06 s.
- [A server that is not malzeit's sends a browser a huge change] → each browser's work is
  linear in the change; the limits protect the server's lock, which everyone in a room shares.
