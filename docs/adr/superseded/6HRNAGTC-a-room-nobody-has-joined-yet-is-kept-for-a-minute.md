# ADR-6HRNAGTC: A room nobody has joined yet is kept for a minute, and rooms nobody joined give way first

**Context.** ADR-6HPJB6KJ limits a server to 100 rooms, and at the limit a new room takes the
place of the room that has been empty longest. A room counts as empty from the moment it was
made, so a room shared a moment ago, whose maker has not joined yet, could be the one that
gave way. Anyone who reaches the port can make rooms, and a script that does it in a loop
pushed out every room a team had used. Who may reach the server stays out of malzeit's hands
(ADR-6HK9Y3J5).

**Decision.** A room remembers whether anyone ever joined it.

- A room nobody has joined yet does not give way in the first 60 seconds after it was made.
- At the limit, rooms nobody ever joined give way first, the one made first; only when there
  is none, the room that has been empty longest.
- The server holds at most 10 rooms nobody has joined yet. A new room beyond them takes the
  place of the oldest of them once it is past its minute, or is refused with status 503. The
  minute alone would not stop a fast loop: its rooms would all be protected, and only the
  rooms people used could give way.

Both numbers are constants, not options.

**Alternatives.** A limit of new rooms per client address: behind a reverse proxy every
request comes from the proxy, so it needs `X-Forwarded-For` and an option that names the
trusted proxies. Keeping the old order and saying that a loop empties a server: simple, but a
script of a few lines could then take every board of a team away within a second. Giving a new
room a time of emptiness in the future: it mixes two orders into one number and moves the
expiry.

**Consequences.** A loop that only makes rooms pushes out at most 10 rooms people used, and
after that only its own rooms; while it runs, a colleague's Share can get 503. A script that
joins and leaves each room it makes can still push out used rooms; only access control in
front of the server, such as a reverse proxy with a login, stops that, and README says so. Ten
colleagues who all share in the same minute without joining are the one honest case the cap
refuses, and they can try again a minute later. This amends ADR-6HPJB6KJ.
