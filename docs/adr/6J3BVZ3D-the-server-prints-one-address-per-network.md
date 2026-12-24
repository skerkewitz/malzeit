# ADR-6J3BVZ3D: The server prints one address per network interface, that of the default route first

**Context.** With a LAN and a VPN the server could print only one of the two addresses, and the Share
dialog, which takes the same list, lacked the link a colleague needed (issue #388). It asked for the
addresses of the machine's name, which on Debian and in WSL is 127.0.1.1, and added that of the
default route. Python's standard library lists the interfaces, but not their addresses.

**Decision.** On Linux and macOS the server asks the system for the flags and the IPv4 address of each
interface, with two `ioctl` requests whose numbers it holds for each of the two systems. It leaves out
loopback, interfaces that are down or connected to nothing, and those without an address. On Windows,
which has no such request in Python, and wherever asking fails, it goes by the machine's name as before.
The address of the default route comes first in every case, because the lookup now also finds networks of
containers and virtual machines, which no colleague can reach. The others follow in the system's order.

**Alternatives.** Promising less in the specification and naming only `--host`: no code, but the missing
address is the one that people with a VPN need. Leaving out interfaces by their names, such as
`docker0`: names differ between systems and versions, and a wrong guess hides an address that works.
Running `ip` or `ifconfig` and reading what they print: neither is on every machine, and their output
is made for people. Calling the system's `getifaddrs` through `ctypes`: it gives every address, but its
structures differ between the systems and a mistake in them ends the process.

**Consequences.** A machine with containers shows a few addresses that lead nowhere for a colleague. Of
several addresses on one interface only the first is listed, besides that of the default route. On
Windows an address can still be missing; `--host` with that address prints it. A third system needs its
two numbers in `INTERFACE_REQUESTS`.
