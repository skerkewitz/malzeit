# Proposal

## Why

The server answers every request that reaches its port (issue #34). A page on another site,
open in a tab of the host or a colleague, can make rooms with a cross-site `text/plain` POST,
and through DNS rebinding it can read `/api/addresses`, the machine's network addresses. The
request handler also has no socket timeout (issue #35): a client that sends half a request, or
less body than its `Content-Length`, holds a server thread forever, one more on a shared server
that runs for weeks (ADR-6HPJB6KJ).

## What Changes

- The server answers a request only when its `Host` names an IP address, `localhost`, this
  machine's name, or a name given with the new, repeatable option `--allow-host NAME`. Any
  other name gets status 403 with a message that names the option.
- A POST or PUT whose `Origin` names another scheme, host or port than `Host` gets status 403.
  The content type stays unchecked, because `sendBeacon` sends `text/plain`.
- A connection that sends or takes nothing for 30 seconds is closed. Event streams write a
  comment every 15 seconds and read nothing, so they go on.
- A decision record for the host and origin check.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `server`: which requests the server answers, the option `--allow-host`, and the timeout.

## Impact

- `server/malzeit_server/handler.py`, `server.py`, `cli.py`; `server/tests/`.
- `README.md`: the option, and what a reverse proxy has to pass on.
- `docs/ADR.md` with a new record.
- No change in the browser app: its pages send requests to the name they were loaded from.
