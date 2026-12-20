# ADR-6HR66APX: A room takes no browser that draws an older file format than the room has seen

**Context.** Everyone in a room changes one board, and the server orders the changes
(ADR-6HM0645P). The server checks only the shape of a change and applies it. Each browser
leaves out a change whose result it cannot draw, and a browser that joins later leaves out
every object it cannot draw from the board it is sent. So when one browser cannot draw what
another makes, the people already in the room keep an object in its last state they could
draw, someone who joins later does not have it at all, and the server has a third board.

The accidental cause is two versions of malzeit in one room. It became real with file format
version 3, whose shapes a tab of malzeit 0.2.0 cannot draw (ADR-6HPC35GD). A shared server
that is upgraded while tabs are open (ADR-6HPJB6KJ) makes it likely: the tabs keep the old
app until they are reloaded.

**Decision.** The owner chose to check the version when a browser joins.

- Each browser sends the highest file format version it can draw, a whole number, when it
  creates a room, joins or connects again, and with each batch of messages.
- A room keeps the highest number it was sent. A browser with a lower number is refused with
  status 409. Its page says in a dialog that the room uses a newer malzeit and offers a button
  that reloads the page; the server serves the newest app, so the reload fixes it. The
  browser keeps its copy of the room's board, as when a room is gone.
- A browser that joins with a higher number raises the room's number. Everyone in the room
  with a lower number gets the event `outdated` on their stream, the stream ends after it, and
  they are out of the room at once, before the newer browser's welcome and first change.
- A request without a version comes from a malzeit older than this record. The stream and
  the messages of such a page get 404 and a new room gets 409. A tab of 0.2.0 then shows the
  dialog it has for a room that is gone, which is also true: it meets the new server only
  after the restart that ended every room. If it tries to share its copy, it says "The server
  could not start a room."
- A number higher than the server's own app is accepted: the server does not know which
  version its app draws.
- The server compares the numbers and learns nothing about objects, so it stays as small as
  ADR-6HPH4VR6 and ADR-6HPJB6KJ want it.

**Alternatives.** Browsers that keep the server's board exactly and leave out only what they
cannot draw when drawing: it covers a hostile or broken sender too, but rewrites the core of
the sync code, where the confirmed board, the pending changes and undo meet. The server
checking whether an object can be drawn: the rules of every object type would be written
twice, in Python and in TypeScript, and drift. Leaving browsers already in the room until
they connect again: a browser whose stream does not drop would stay for the whole call,
leaving out the newer objects without anyone noticing. Treating a missing version as the
lowest number everywhere: a tab of 0.2.0 would get 409 on the check it makes after a refused
stream and show "Connection lost" for ever.

**Consequences.** Two browsers of the same version cannot end with different boards by
accident any more. A program that is not malzeit, or a broken one, can still send under the
room's version what malzeit cannot draw; the server keeps it and the boards then differ.
That is accepted; covering it is the first alternative. A newer malzeit that joins ends the
call for the older tabs until they reload, and changes they had not sent yet are lost with
the reload. After a rollback of the server while tabs of the newer version are open, such a
tab can make a room that nobody with the server's app can join, and a reload does not help
them; the person with the newer tab has to reload it. Every tab opened before this record
cannot make a room on an upgraded server until it is reloaded. The room interface carries a
version on three requests, and the README documents it. This amends ADR-6HM0645P.
