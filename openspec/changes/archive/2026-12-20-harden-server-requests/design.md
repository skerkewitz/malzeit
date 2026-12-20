# Design

## Context

Issues #34 and #35. The server is `http.server` from the standard library (ADR-6HK9Y1XX) with
one thread per connection; live updates are Server-Sent Events and POST (ADR-6HPH4VR6).

## Decisions

### Host names the server answers to

A request whose `Host` the server does not know gets 403, whatever its method or path. DNS
rebinding needs a name the attacker controls, and IP addresses, `localhost` and names under
`.localhost` cannot be rebound; browsers resolve `.localhost` to the loopback address
themselves. This machine's name comes from `socket.gethostname()`, with its first part and that
part with `.local`, the mDNS name. Its full name with the domain would need a DNS query, which
can hang (see `AppServer.server_bind`); `--allow-host` adds it, and the name of a proxy. Checking
every request, not only `/api/addresses`, means no answer has to be judged worth protecting, and
a colleague who uses an unknown name sees the reason at once on the first page rather than a
failing Share later. A request without `Host` is answered: browsers always send one. The record
is ADR-6HR7N7Y5.

### Origin on requests that change something

POST and PUT with an `Origin` that differs from `Host` in scheme, host or port get 403. A
`Host` without port stands for the default port of the origin's scheme, as a proxy that passes
`$host` sends it. `Origin: null` is refused. A request without `Origin` is answered: browsers
send it with every POST and PUT, so only programs that need no page come without one. GET stays
open to other origins, because images and links on other pages load the app.

### Timeout

`AppHandler.timeout = 30`. `StreamRequestHandler.setup` puts it on the socket, and
`BaseHTTPRequestHandler.handle_one_request` closes the connection when a read times out, also a
read of a body inside `do_POST`. An idle keep-alive connection is closed after 30 seconds too,
which browsers handle by opening a new one. An event stream reads nothing after its request and
writes at least every 15 seconds; a write blocks only when the browser stopped reading, and then
ends with the timeout, as the 8 MB bound would end it later (server spec, "A stream that does not
keep up is closed").

## Risks

- A colleague opens the server under a name it does not know: the 403 page names
  `--allow-host`, and the README says when it is needed.
- A reverse proxy that does not pass the browser's `Host` makes every POST fail the origin check;
  the README gives the nginx line.
