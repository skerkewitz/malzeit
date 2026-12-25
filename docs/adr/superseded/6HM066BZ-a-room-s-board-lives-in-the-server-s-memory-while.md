# ADR-6HM066BZ: A room's board lives in the server's memory while the server runs

**Context.** ADR-6HKP79KV keeps the own board in the browser and has the server store no
boards, and it left open where a room's board lives once rooms exist. Someone joining a room
needs the board as it is now, from somewhere that is up while the call runs. The person who
runs malzeit starts the server for a call and stops it afterwards; the release has nothing
but Python 3 and the standard library (ADR-6HK9Y1XX).

**Decision.** The server holds each room's board in memory, from the moment someone shares a
board until the server stops; a room nobody is in stays until then too. Every browser in a
room keeps a copy of the room's board in its `localStorage`, under a key of its own per room
and apart from the own board, at most five rooms. When the server no longer knows a room (it
was restarted), the browser offers to share its copy as a new room. Saving a room's board to a
file works as for the own board.

**Alternatives.** Rooms written to files on the server: they would survive a restart, but
whoever runs the server would collect the boards of every call, and a folder of boards needs
rules for cleaning up that nobody asked for. Keeping the board in the browsers only and
sending it peer to peer: someone has to send the board to a newcomer, and if the sharer has
left, nobody may hold the whole of it.

**Consequences.** A server restart ends every room; the people in it lose the room but keep
their copies, and one of them can share it again under a new link. A long-running server
holds every room shared since it started, so its memory grows with them; a board is limited
in size, and the rooms of a few calls are small. This amends ADR-6HKP79KV.
