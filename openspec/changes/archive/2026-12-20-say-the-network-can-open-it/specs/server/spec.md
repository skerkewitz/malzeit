## MODIFIED Requirements

### Requirement: Print the addresses to share
On start the server SHALL print the address to open on the same machine and, when it listens
on all interfaces, one address for each IPv4 address of the machine's network interfaces.
When it listens on an address that is not a loopback address, it SHALL also print one line
that says anyone on this network can open malzeit, a room only with its link, and that
`--host 127.0.0.1` keeps it to this machine.

#### Scenario: Addresses after start
- **WHEN** the server starts without options on a machine whose network address is 192.168.1.20
- **THEN** it prints `http://localhost:8080/` and `http://192.168.1.20:8080/`

#### Scenario: The network can open it
- **WHEN** the server starts without options
- **THEN** it prints that anyone on this network can open malzeit, but a room only with its link, and that `--host 127.0.0.1` keeps it to this machine

#### Scenario: Only this machine says nothing more
- **WHEN** the server starts with the option `--host 127.0.0.1`
- **THEN** it prints the address to open on this machine and no line about the network
