# ADR-6HK9Y7A7: Live updates start with Server-Sent Events and POST behind a transport interface

**Context.** The server uses only the Python standard library (ADR-6HK9Y1XX), which has no
WebSocket server. Server-Sent Events are plain HTTP and need only a few dozen lines there.
With one driver at a time (ADR-6HK9Y421), changes go mostly one way: from the driver through
the server to the watchers. The owner expects to switch to WebSocket later anyway.

**Decision.**

- From server to browser: Server-Sent Events (`EventSource`). From browser to server: `fetch`
  POST requests. The client collects the driver's changes and sends them in batches every few
  tens of milliseconds, not one request per mouse event.
- All traffic consists of JSON messages with a type. The messages do not depend on how they
  are carried.
- The client has one transport interface (send, receive, connection state), and the server
  one matching layer. Nothing else knows which transport is in use.
- A switch to WebSocket is expected, when everyone draws at the same time or when SSE causes
  trouble in practice.

**Alternatives.** WebSocket from the start: the standard library would need a hand-written
WebSocket layer, or the zip would have to carry a library. Postponed, not rejected.

**Consequences.** `EventSource` reconnects by itself after a network drop. The switch to
WebSocket replaces one transport implementation on each side and gets a record that supersedes
this one; it will also have to decide between writing the WebSocket layer by hand and shipping
a library, which touches ADR-6HK9Y1XX.
