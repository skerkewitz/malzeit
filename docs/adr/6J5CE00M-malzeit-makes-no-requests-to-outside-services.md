# ADR-6J5CE00M: malzeit makes no requests to outside services, except for short links from is.gd on a server started for them

**Supersedes.** ADR-6HK9Y204, ADR-6HTEJJTC

**Context.** Online services are not allowed at work for security reasons, and company networks may block traffic to
the outside. A board can hold internal information.

One case needs an outside service. A room link holds the server's name and a UUID. On a public demo server, behind a
tunnel or a proxy with a long name, nobody can type it or read it out in a call. A URL shortener solves that, but it
learns every link it is given, and whoever has a room's link can join it (ADR-6HK9Y3J5). A short code can also be
found by trying, which a UUID cannot. For a demo that is acceptable. On a server at work nobody should be able to send
a room link outside.

**Decision.** Every script, style sheet, font and library, Mermaid included, is bundled into the build. The browser
app talks only to the malzeit server it was loaded from, and the server talks only to its clients. No CDN, no
analytics, no update check.

There is one exception: the server can fetch a short link for a room from is.gd. It is off unless whoever starts the
server gives both `--allow-short-links` and `--unsafe`.

- `--allow-short-links` without `--unsafe` stops the start with the reasons above. `--unsafe` does nothing alone. It
  marks options that weaken the protection of the rooms, so that nobody turns one on without having read that it does.
- The server makes the request. The browser app still talks only to its own server, and the Content Security Policy
  (ADR-6HR8ZMTT) stays as it is. A page cannot switch short links on.
- The server shortens only a room's own link at the address the asking page was opened at, once for each room. It
  follows no redirect and accepts only an address `https://is.gd/<code>`.
- While short links are off, the request for one answers 404 and no page sends it.

Any other request to an outside service needs a decision of its own, which replaces this record.

**Alternatives.** The page asks is.gd itself: the policy would have to allow another origin, and the choice would sit
in the browser. TinyURL: links made through its free interface go to a page of its own first, while is.gd redirects
straight to the room. `--allow-short-links` alone: it would not say that a server started this way should not be the
normal case.

**Consequences.** The build is larger; Mermaid alone is several megabytes, which is fine for a local server. A library
update reaches users only with a new release. The rule covers malzeit when it runs; development tools such as npm and
OpenSpec may use the internet at build time.

On a server with both options, is.gd knows the link of every room for which a page asked for a short one, and anyone
who guesses a code gets into the room while it lives. The short link stays at is.gd after the room is gone and then
leads to a room that no longer exists. A page opened at `localhost` gets no short link. When is.gd is down or refuses,
the page shows the room link alone. Tests never contact is.gd: they replace the service's address inside the process,
and there is no option for that.
