# server Specification

## Purpose

The malzeit server is the program a user starts on their own machine or on a shared server at
work. It serves the browser app to everyone who opens its address, without needing anything
installed beyond Python 3. What it does with rooms is in `room-server`.

## Requirements

### Requirement: Start with nothing but Python
The server SHALL start from a start script on a machine that has Python 3.9 or later and no
other packages installed. There SHALL be a start script for Windows and one for Linux and
macOS.

#### Scenario: Start on a clean Python installation
- **WHEN** a user runs the start script on a machine with Python 3.9 or later and no packages installed with pip
- **THEN** the server starts and serves the app

### Requirement: Listen on the network
By default the server SHALL listen on all network interfaces on port 8080, so that other
machines can open the app. Command-line options SHALL set another port and another listen
address.

#### Scenario: Default address
- **WHEN** the server starts without options
- **THEN** it accepts connections on port 8080 on every network interface of the machine

#### Scenario: Another port
- **WHEN** the server starts with the option `--port 9000`
- **THEN** it accepts connections on port 9000

#### Scenario: Only this machine
- **WHEN** the server starts with the option `--host 127.0.0.1`
- **THEN** it accepts connections only from the same machine

#### Scenario: Port already in use
- **WHEN** the server starts and the port is already taken
- **THEN** it exits with a message that names the port and the option to choose another, and without a stack trace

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

### Requirement: Serve the app
The server SHALL answer `GET /` with the app's page and serve the app's files with content
types the browser accepts for them. A path that matches no file SHALL get status 404.

#### Scenario: Open the app
- **WHEN** a browser opens the server's address
- **THEN** it receives the app's page and every file the page loads

#### Scenario: Unknown path
- **WHEN** a client requests `/no-such-file.js`
- **THEN** the server answers with status 404

### Requirement: Serve only the app's files
The server SHALL NOT return any file outside the folder of the built app, whatever the
requested path.

#### Scenario: Path that leaves the app folder
- **WHEN** a client requests `/../server/main.py` or an encoded form of it such as `/%2e%2e/server/main.py`
- **THEN** the server answers with status 404 and returns no file content

### Requirement: Explain a missing build
When the built app is missing, the server SHALL exit with a message that says how to build it.

#### Scenario: Started before building
- **WHEN** the server starts and the folder of the built app does not exist
- **THEN** it exits with a message that names the build command

### Requirement: No requests to the outside
Neither the server nor the app it serves SHALL make requests to any host other than the
server itself (ADR-6HK9Y204). The one exception is the server's request for a room's short link,
on a server started with the options for it (see "The options for short links"); the app
SHALL NOT make requests to another host even then.

#### Scenario: Load the app
- **WHEN** a browser loads the app
- **THEN** every request the page makes goes to the server it was loaded from

### Requirement: Stop cleanly
The server SHALL stop when the user presses Ctrl+C in its terminal, without printing a stack
trace.

#### Scenario: Ctrl+C
- **WHEN** the user presses Ctrl+C in the terminal that runs the server
- **THEN** the server stops, prints that it stopped, and the port is free again

### Requirement: Only requests meant for this server
The server SHALL answer a request only when its `Host` header names an IP address,
`localhost` or a name under `.localhost`, this machine's name, or a name given with the
command-line option `--allow-host`, which MAY be given more than once. It SHALL refuse any
other request with status 403 and a message that names the option. The server SHALL refuse a
POST or PUT whose `Origin` header names another scheme, host or port than its `Host` with
status 403, whatever its content type.

#### Scenario: A colleague opens the server's address
- **WHEN** a colleague opens `http://192.168.1.20:8080/` and shares a board
- **THEN** the server serves the app and makes the room

#### Scenario: DNS rebinding
- **WHEN** a request for `/api/addresses` arrives with the header `Host: rebind.example:8080`
- **THEN** the server refuses it with status 403

#### Scenario: A server behind a proxy
- **WHEN** the server was started with `--allow-host malzeit.example.com`, and a page loaded from `https://malzeit.example.com/` makes a room through the proxy
- **THEN** the server makes the room

#### Scenario: A page of another site
- **WHEN** a page of `http://evil.example` sends a `text/plain` POST to `/api/rooms` of the server
- **THEN** the server refuses it with status 403 and makes no room

### Requirement: A connection that stalls is closed
The server SHALL close a connection that sends or takes nothing for 30 seconds, also in the
middle of a request. An event stream SHALL stay open while its browser reads it.

#### Scenario: Half a request
- **WHEN** a client sends the first lines of a request and then nothing
- **THEN** the server closes the connection after 30 seconds and goes on serving everyone else

#### Scenario: A quiet room
- **WHEN** nobody in a room draws for ten minutes
- **THEN** the event streams of the people in it stay open

### Requirement: The browser keeps the page to its own origin
The server SHALL send a Content Security Policy with every answer that lets the page load
scripts, styles, fonts and workers and connect only to its own origin, show pictures from
there and from `data:` URLs, and run no inline script, no inline style and no `eval`
(ADR-6HK9Y204, ADR-6HR8ZMTT). Everything the app does SHALL work without breaching it.

#### Scenario: Open the app
- **WHEN** a browser opens the app's page or a room link
- **THEN** the answer carries the header `Content-Security-Policy: default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'`

#### Scenario: Work in a room
- **WHEN** two people in a room write notes, draw Mermaid diagrams, paste a picture and export the board as PNG and SVG
- **THEN** the browser reports no breach of the policy

#### Scenario: Content that tries to reach another host
- **WHEN** code in the page asks for a picture or data from another host, adds an inline script or calls `eval`
- **THEN** the browser blocks it and makes no request to the other host

### Requirement: The build the server runs
The build of the browser app SHALL record its version, the short hash of the commit it was made
from and the time of the build, for the server to read when it starts, without git. A build
outside a git checkout SHALL record `dev` instead of a hash, and a build with changed files SHALL
say so after the hash. A server that finds no such record SHALL start all the same.

#### Scenario: A release
- **WHEN** the server is started from an unpacked release zip
- **THEN** it knows the version, the commit and the build time of the release

#### Scenario: No record of the build
- **WHEN** the server is started with an app folder that has no record of its build
- **THEN** it serves the app, and the info page says that the build is unknown

### Requirement: The info page
The server SHALL answer `/info` with a page that shows its version, commit and build time in UTC,
the settings of its rooms as the server was started with them (hours an empty room is kept, most
rooms, objects and patches), and the fixed limits of a room and of one request.

#### Scenario: Open the info page
- **WHEN** a server was started with `--max-rooms 7 --empty-room-hours 2.5` and someone opens `/info`
- **THEN** the page shows the server's version, commit and build time, 7 rooms, 2.5 hours, and the limits of 20 MB for a board and 100 MB for pictures

### Requirement: What the info page keeps to itself
The info page SHALL NOT show the host names the server answers to, the address it listens on, or
how many rooms are in use, since anyone who reaches the server can open it.

#### Scenario: What the info page keeps to itself
- **WHEN** a server was started with `--allow-host malzeit.example.com` and holds a room, and someone opens `/info`
- **THEN** the page names neither `malzeit.example.com` nor the number of rooms in use

### Requirement: The info page tells an old tab
When the info page is opened from a tab whose build differs from the server's, the page SHALL
show both builds and say that reloading the tab brings the server's.

#### Scenario: A tab from before an upgrade
- **WHEN** a tab of version 0.3.0 opens the info page of a server that runs 0.3.1
- **THEN** the page shows both versions and says to reload the tab

#### Scenario: A tab of the same build
- **WHEN** a tab with the server's build opens the info page
- **THEN** the page shows that build once

### Requirement: The options for short links
Short links SHALL be off unless the server is started with both `--allow-short-links` and
`--unsafe`. With `--allow-short-links` alone the server SHALL NOT start, and SHALL say that is.gd
learns every room link, that a short link can be guessed, and that `--unsafe` accepts this.
`--unsafe` alone SHALL change nothing. A server with short links on SHALL say so at its start.
While short links are off, the server SHALL answer a request for one with status 404 and
contact no other host.

#### Scenario: Short links without --unsafe
- **WHEN** the server is started with `--allow-short-links` and without `--unsafe`
- **THEN** it exits with a message that gives the reason and names `--unsafe`, and without a stack trace

#### Scenario: --unsafe alone
- **WHEN** the server is started with `--unsafe` only, and a request for a room's short link arrives
- **THEN** the server answers it with status 404 and contacts no other host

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
