# ADR-6HKP79KV: Boards are saved as files through the browser and kept in its local storage

**Context.** A board has to outlive the page: the owner wants to save it at the end of a call,
open it again later, and not lose it to an accidental reload. The format is settled as a
versioned JSON `.malzeit` file (ADR-6HK9Y5RS). A colleague may open the board over plain HTTP
at a network address, where the page is not a secure context, and Firefox has no File System
Access API at all. Rooms, which will need the server to hold a board, do not exist yet.

**Decision.** Saving downloads the board as a `.malzeit` file through the browser, and opening
reads a file the user picks or drops on the canvas; the file never passes through the server.
The current board is also kept in the browser's `localStorage`, so it comes back after a
reload or a closed tab. The server stores no boards for now.

**Alternatives.** The File System Access API, which can save over the opened file: missing
over plain HTTP and in Firefox, so saving would differ between the person running the server
and the colleagues. A folder of boards on the server: only whoever runs the server would have
the files, and it would anticipate how rooms keep their boards. `sessionStorage` instead of
`localStorage`: it loses the board when the tab is closed. IndexedDB: asynchronous, so a board
cannot be written reliably while the page closes.

**Consequences.** Saving works the same everywhere, but each save is a new download, and the
browser may name a second one `name (1).malzeit`. A board kept in the browser stays on that
machine and in that browser profile, one per address; `localStorage` holds a few megabytes,
so a very large board has to be saved to a file. When rooms come, a decision on where a room's
board lives will amend this one.
