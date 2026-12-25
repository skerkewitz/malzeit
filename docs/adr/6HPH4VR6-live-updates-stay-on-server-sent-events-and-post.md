# ADR-6HPH4VR6: Live updates stay on Server-Sent Events and POST until they are measured to be a problem

**Supersedes.** ADR-6HK9Y7A7

**Context.** ADR-6HK9Y7A7 chose Server-Sent Events and POST as a start and expected a switch
to WebSocket "when everyone draws at the same time or when SSE causes trouble in practice".
Everyone has drawn at the same time since ADR-6HM0645P, and the change that built it kept SSE
and POST. Its load test ran eight browser pages on a board of 2000 objects for a minute, all
on one machine: a change took 39 ms in the median from its author's POST to the other pages,
95% took under 130 ms, and the server used 9% of one processor core. Across a real network
this is untried. One limit is known and documented in the README: a browser opens at most six
connections to one server and each room tab holds one, so a sixth room tab of the same browser
hangs.

The Python standard library has no WebSocket server (ADR-6HK9Y1XX). A WebSocket layer written
by hand would remove the tab limit and add no capacity, because the server would still run one
thread per connection and one thread at a time.

**Decision.**

- Live updates stay as they are: Server-Sent Events from the server and POST to it, on the
  Python server.
- They stay until they are measured to be a problem. Signs to look for: lag across a real
  network, more than five room tabs in one browser becoming normal, or a shared server with
  more people than one Python process carries.
- WebSocket is not written by hand for the Python server. If the transport changes, it changes
  together with the server, so that the effort buys more than a different way to carry the
  same messages. The owner's idea for that day is a server in Rust with WebSocket; that is not
  decided.
- Until then the time goes into the browser app.
- What ADR-6HK9Y7A7 set up stays: all traffic is JSON messages with a type, which do not
  depend on how they are carried; the client has one transport interface and the server one
  matching layer.

**Alternatives.** WebSocket written by hand for the Python server: an estimated 200 to 300
lines of protocol to own, reconnecting to write by hand where `EventSource` does it today, and
a check of the `Origin` header that becomes necessary, because a browser lets any page open a
WebSocket to any server. It would remove a limit nobody has hit. A WebSocket library in the
zip: against ADR-6HK9Y1XX. Leaving ADR-6HK9Y7A7 as it was: its first trigger had passed
without the switch, so it told every reader that a switch was due.

**Consequences.** The limit of about five room tabs per browser stays, and stays documented.
Each person drawing sends a POST about every 33 ms; how that behaves across a network is still
to be measured. A later change of transport gets a record that supersedes this one, and it has
to settle what becomes of ADR-6HK9Y1XX for that server. Two things keep such a change small:
messages that do not depend on the transport, and a server that knows only how to add, remove
and set objects. This supersedes ADR-6HK9Y7A7.
