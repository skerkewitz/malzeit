# ADR-6HR7N7Y5: The server answers only to known host names and refuses changes from pages of other origins

**Context.** The server has no accounts (ADR-6HK9Y3J5), and until now it answered every
request that reached its port. A page on another site that the host or a colleague visits in
another tab could make rooms with a cross-site `text/plain` POST, which a browser sends
without asking the server first. Through DNS rebinding, where a foreign name is made to point
at the machine, such a page could also read the server's answers, such as `/api/addresses`
with the machine's network addresses. Existing rooms are out of reach because their IDs are
random UUIDs. A shared server (ADR-6HPJB6KJ) runs for weeks and is reached by many browsers,
which makes both more likely.

**Decision.** The server answers a request only when its `Host` names an IP address,
`localhost` or a name under `.localhost`, this machine's name as the system gives it (also its
first part, and that part with `.local`), or a name given with `--allow-host`. Any other name
gets status 403, for every method and path: a rebound page can then read nothing, and the
check needs no list of which answers are worth protecting. A POST or PUT whose `Origin` names
another scheme, host or port than `Host` gets 403 as well. A request without `Host` or without
`Origin` is answered: browsers always send `Host`, and send `Origin` with every POST and PUT,
so only programs that need no page come without them. The content type is not checked,
because `sendBeacon` sends `text/plain`.

**Alternatives.** A token in the page that each request must send back: it protects the same
requests, but the page would have to be generated per load, and the room interface changes
for every client. Requiring `application/json`, which a cross-site form cannot send: it breaks
`sendBeacon`, and does nothing against DNS rebinding. Looking up the machine's full name with
its domain: the DNS query can hang on company networks, the reason `server_bind` skips it;
`--allow-host` covers that name.

**Consequences.** A colleague who opens the server under a name the server does not know,
such as the machine's full DNS name or a proxy's name, gets a 403 that names `--allow-host`
until the server is started with it. A reverse proxy has to pass on the browser's `Host`
(nginx: `proxy_set_header Host $host;`), or the POSTs of every page fail the `Origin` check.
