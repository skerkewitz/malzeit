# ADR-6J5CE0G9: A person's own board is saved as a file through the browser and kept in the browser's storage, and never passes through the server

**Supersedes.** ADR-6HKP79KV

**Context.** A board has to outlive the page: the owner wants to save it at the end of a call, open it again later,
and not lose it to an accidental reload. The format is a versioned JSON file (ADR-6J5CE0DS). A colleague may open the
board over plain HTTP at a network address, where the page is not a secure context, and Firefox has no File System
Access API at all. The first record on this said that the server stores no boards. That holds for the own board; a
shared board is held by its room (ADR-6J5CE07S).

**Decision.** Saving downloads the board as a `.malzeit` file through the browser, and opening reads a file the user
picks or drops on the canvas. The file never passes through the server.

The current board is also kept in the browser's `localStorage`, so it comes back after a reload or a closed tab. The
pictures of its images go into IndexedDB, as they do not fit there (ADR-6J5CE0H3). The server sees a board only when
somebody shares it. While the user is in a room, the own board stays kept as it was, and the room's copy has a key of
its own.

**Alternatives.** The File System Access API, which can save over the opened file: missing over plain HTTP and in
Firefox, so saving would differ between the person running the server and the colleagues. A folder of boards on the
server: only whoever runs the server would have the files. `sessionStorage` instead of `localStorage`: it loses the
board when the tab is closed. IndexedDB for the board too: asynchronous, so a board cannot be written reliably while
the page closes. A picture has time, since it is added once and does not change.

**Consequences.** Saving works the same everywhere, but each save is a new download, and the browser may name a second
one `name (1).malzeit`. A board kept in the browser stays on that machine and in that browser profile, one per
address, and with several tabs open it is the one that changed last (ADR-6J36864M). `localStorage` holds about 5
million characters. A board of nine 4K screens fits (ADR-6HPH4XF4); one that does not has to be saved to a file, and
malzeit says so.
