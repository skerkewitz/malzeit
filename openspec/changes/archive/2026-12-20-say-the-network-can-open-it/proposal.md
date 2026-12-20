# Proposal

## Why

The server listens on every network interface by default, which is what a call with
colleagues needs. On hotel or public Wi-Fi the laptop then serves strangers too, and the
startup message only says "Colleagues can open:". Nothing tells the person who started it
that anyone on the network reaches the server, or how to keep it to their own machine
(issue #40).

## What Changes

- When the server listens on an address other machines can reach (the default, every
  interface, or one network address), the startup message gets one more line: anyone on
  this network can open malzeit, but a room only with its link, and `--host 127.0.0.1`
  keeps it to this machine.
- On a loopback address (`127.0.0.1`, `localhost`, `::1`) the message stays as it is.
- The line says no more than holds: strangers reach the start page and can make rooms of
  their own, but a room is joined only with its unguessable link (ADR-6HK9Y3J5), and the
  server answers only to the host names it knows (ADR-6HR7N7Y5).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `server`: the startup message says when the network can open malzeit.

## Impact

- `server/malzeit_server/cli.py` and `server/tests/test_server.py`.
- `README.md`, where it describes what the server prints.
- No new dependency, no change to the room interface.
