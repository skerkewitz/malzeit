# ADR-6HPJB6KJ: malzeit runs on a laptop or on a shared server, and empty rooms expire

**Context.** malzeit was built for one way of running it: someone unzips the release, starts
the server for a call and stops it afterwards (ADR-6HK9Y1XX). `docs/vision.md` also names "a
server at work", but nothing was built or documented for that, and whether colleagues can
reach a server on a laptop is still open: company firewalls and VPNs often block connections
between client machines. ADR-6HM066BZ let a room live until the server stops and accepted
that a long-running server holds every room shared since it started. On a server that runs
for weeks that has no end: a room may hold a board of 20 MB and 100 MB of pictures, and
anyone who reaches the port can make rooms. An event stream whose browser stops reading, such
as a laptop gone to sleep, collected every event of its room without a bound.

**Decision.** Both ways of running malzeit are supported, from the same code: on a laptop for
a call, and as a server that runs for weeks and that a team shares. The release zip and the
start scripts are the same for both, and neither way needs an option.

- A room with nobody in it expires: the server removes it 24 hours after the last person
  left, or after it was made if nobody joined (`--empty-room-hours`). A room with someone in
  it never expires.
- The server holds at most 100 rooms (`--max-rooms`). At the limit a new room takes the place
  of the room that has been empty longest; only when every room has someone in it is a new
  one refused.
- The server holds at most 8 MB of waiting events for one stream and closes a stream that
  falls further behind. The browser connects again and gets the board as it is then.

A room that expired is, for the browser, a room lost to a restart: it says the room is gone
and offers to share its copy as a new room, as ADR-6HM066BZ describes.

**Alternatives.** A second program or a mode switch for the shared server: two things to
test and document, and the laptop loses nothing by the limits, since a call never comes near
them. Rooms written to disk so that they survive for good: ADR-6HM066BZ decided against it,
and a shared server would collect the boards of every team. Refusing new rooms at the limit
instead of removing empty ones: a server would be unusable for up to a day while it holds a
hundred rooms nobody is in.

**Consequences.** A room is no place to keep a board: a day after everyone left, its link
leads nowhere, on a laptop as on a server. What lasts is the `.malzeit` file and the copies
in the browsers (ADR-6HKP79KV). The memory of a server is bounded by its options, though
loosely: 100 rooms at their limits are 12 GB. `README.md` describes how to run malzeit as a
service, with an example systemd unit and what a reverse proxy has to do. Who may reach a
shared server is not decided here: every link still opens for anyone who has it
(ADR-6HK9Y3J5), and anyone who reaches the port can make rooms. The open question whether
colleagues can reach a laptop stays in `docs/vision.md` until it is tested. This amends
ADR-6HM066BZ.
