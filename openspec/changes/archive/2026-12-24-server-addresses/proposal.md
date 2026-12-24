# Proposal

## Why

With a LAN and a VPN the server can print only one of the two addresses, so the link a colleague needs may be
missing, also from the Share dialog (issue #388). The specification promises one for each interface on every system,
which Python's standard library cannot give on Windows.

## What Changes

- On Linux and macOS the server prints one address for each network interface that is up and connected.
- The address of the default route comes first, in the start output and in the Share dialog.
- For Windows the specification promises what the system gives for the machine's name.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `server`: which addresses it prints on each system, and in which order.
- `rooms`: the links of the Share dialog stand in the server's order.

## Impact

- `server/malzeit_server/server.py`, and the README, which names `--host` for an address that is missing.
- The file format and the room interface do not change.
- ADR-6J3BVZ3D is new and holds the design; there is no design document.
