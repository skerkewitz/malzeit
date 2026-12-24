## MODIFIED Requirements

### Requirement: Print the addresses to share
On start the server SHALL print the address to open on the same machine and, when it listens
on all interfaces, the machine's addresses for colleagues (see "The addresses for colleagues").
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

## ADDED Requirements

### Requirement: The addresses for colleagues
On Linux and macOS the addresses for colleagues SHALL be one IPv4 address for each network interface
that is up, connected and has one. On Windows, and where the system does not tell them, they
SHALL be those the system gives for the machine's name, which can lack one, and that of the default
route. The address of the default route SHALL come first, and loopback SHALL be left out (ADR-6J3BVZ3D).

#### Scenario: Several networks
- **WHEN** the server starts without options on a Linux machine with containers at 172.17.0.1, a VPN at 10.8.0.5 and the default route through 192.168.1.20
- **THEN** it prints all three addresses for colleagues, `http://192.168.1.20:8080/` first

#### Scenario: A network that is not connected
- **WHEN** the server starts on a Linux machine with an address on an interface that is down
- **THEN** it does not print that address
