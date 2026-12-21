# ADR-6HTEJJTC: Short links from is.gd are the one request to an outside service, and only when the server is started for it

**Context.** A room link holds the server's name and a UUID. On a public demo server, behind a
tunnel or a proxy with a long name, nobody can type it or read it out in a call. A URL shortener
solves that, but it is an outside service, and malzeit contacts none at run time
(ADR-6HK9Y204). A shortener learns every link it is given, and whoever has a room's link can join
it (ADR-6HK9Y3J5). A code of six characters can also be found by trying, which a UUID cannot. For
a demo that is acceptable. On a server at work nobody should be able to send a room link outside.

**Decision.** The server can fetch a short link for a room from is.gd. This is the one exception to
ADR-6HK9Y204, and it is off unless whoever starts the server gives both `--allow-short-links` and
`--unsafe`.

- `--allow-short-links` without `--unsafe` stops the start with the reasons above. `--unsafe` does
  nothing alone. It marks options that weaken the protection of the rooms, so that nobody turns
  one on without having read that it does.
- The server makes the request. The browser app still talks only to its own server, and the
  Content Security Policy (ADR-6HR8ZMTT) stays as it is. A page cannot switch short links on.
- The server shortens only a room's own link at the address the asking page was opened at, once for
  each room. It follows no redirect and accepts only an address `https://is.gd/<code>`.
- While short links are off, the request for one answers 404 and no page sends it.

**Alternatives.** The page asks is.gd itself: the policy would have to allow another origin, and
the choice would sit in the browser. TinyURL: links made through its free interface go to a page
of its own first, while is.gd redirects straight to the room. `--allow-short-links` alone: it
would not say that a server started this way should not be the normal case.

**Consequences.** On a server with both options, is.gd knows the link of every room entered at an
address others can reach, and anyone who guesses a code gets into the room while it lives. The
short link stays at is.gd after the room is gone and then leads to a room that no longer exists.
A page opened at `localhost` gets no short link. When is.gd is down or refuses, the page
shows the room link alone. Tests never contact is.gd: they replace the service's address inside
the process, and there is no option for that. This amends ADR-6HK9Y204; any other request to
an outside service needs a record of its own.
