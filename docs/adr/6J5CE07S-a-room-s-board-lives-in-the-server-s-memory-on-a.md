# ADR-6J5CE07S: A room's board lives in the server's memory, on a laptop or a shared server, and rooms nobody is in expire or give way

**Supersedes.** ADR-6HM066BZ, ADR-6HPJB6KJ, ADR-6HRNAGTC

**Context.** Someone joining a room needs the board as it is now, from somewhere that is up while the call runs. The
release has nothing but Python 3 and the standard library (ADR-6HK9Y1XX). At first malzeit was built for one way of
running it: someone starts the server for a call and stops it afterwards, so a room could live until the server
stopped. On a server that runs for weeks that has no end: a room may hold a board of 20 MB and 100 MB of pictures, and
anyone who reaches the port can make rooms. Limiting the number of rooms was not enough either. A room counts as empty
from the moment it was made, so a room shared a moment ago could be the one that gave way, and a script that made
rooms in a loop pushed out every room a team had used. Who may reach the server stays out of malzeit's hands
(ADR-6HK9Y3J5).

**Decision.** The server holds each room's board in memory and writes nothing about rooms to disk. Both ways of
running malzeit are supported, from the same code: on a laptop for a call, and as a server that runs for weeks and
that a team shares. The release zip and the start scripts are the same for both, and neither way needs an option.

How long a room lives:

- A room with someone in it stays as long as the server runs.
- A room with nobody in it is removed 24 hours after the last person left, or after it was made if nobody joined
  (`--empty-room-hours`).
- The server holds at most 100 rooms (`--max-rooms`). At the limit a new room takes the place of one with nobody in
  it: first of the rooms nobody ever joined, the one made first, and only when there is none, of the room that has
  been empty longest. When no room may give way, the new one is refused with status 503.
- A room nobody has joined yet does not give way in the first 60 seconds after it was made.
- The server holds at most 10 rooms nobody has joined yet. A new room beyond them takes the place of the oldest of
  them once it is past its minute, or is refused. The minute alone would not stop a fast loop: its rooms would all be
  protected, and only the rooms people used could give way.

The minute and the 10 rooms are constants, not options.

What the browsers keep: every browser in a room keeps a copy of the room's board in its `localStorage`, under a key of
its own per room and apart from the own board (ADR-6J5CE0G9), for the latest five rooms. When the server no longer
knows a room, because it was restarted or the room expired, the browser says so and offers to share its copy as a new
room. Saving a room's board to a file works as for the own board.

What waits for one event stream is bounded too: the server closes a stream that falls too far behind, and the browser
connects again and gets the board as it is then. How much may wait is in ADR-6J34Q7W0.

**Alternatives.** Rooms written to files on the server: they would survive a restart, but whoever runs the server
would collect the boards of every call, and a folder of boards needs rules for cleaning up that nobody asked for.
Keeping the board in the browsers only and sending it peer to peer: if the sharer has left, nobody may hold the whole
of it. A second program or a mode for the shared server: two things to test and document, while a call on a laptop
never comes near the limits. Refusing new rooms at the limit instead of removing empty ones: a server would be
unusable for up to a day while it holds a hundred rooms nobody is in. A limit of new rooms per client address: behind
a reverse proxy every request comes from the proxy, so it needs `X-Forwarded-For` and an option that names the trusted
proxies.

**Consequences.** A room is no place to keep a board: a day after everyone left, or when the server stops, its link
leads nowhere. What lasts is the `.malzeit` file and the copies in the browsers.

The memory of a server is bounded by its options, though loosely: 100 rooms at their limits are 12 GB. A loop that
only makes rooms pushes out at most 10 rooms people used, and after that only its own; while it runs, a colleague's
Share can get 503. A script that joins and leaves each room it makes can still push out used rooms. Only access
control in front of the server, such as a reverse proxy with a login, stops that, and `README.md` says so, along with
how to run malzeit as a service. Ten colleagues who all share in the same minute without joining are the one honest
case the cap refuses, and they can try again a minute later.
