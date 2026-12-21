# server Specification

## Purpose

The malzeit server is the program a user starts on their own machine or on a shared server at
work. It serves the browser app to everyone who opens its address, without needing anything
installed beyond Python 3.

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

### Requirement: Rooms in memory
The server SHALL keep each room, its board and the people in it in memory, and SHALL keep
nothing about rooms on disk. A room with someone in it SHALL stay for as long as the server
runs. A room with nobody in it SHALL stay until it expires (see "Empty rooms expire") or gives
way to a new room (see "A limit on the number of rooms"). When the server stops, all rooms
SHALL be gone.

#### Scenario: Empty room
- **WHEN** everyone leaves a room and someone opens its link an hour later while the server still runs
- **THEN** the room is there with its board

#### Scenario: Restart
- **WHEN** the server stops and starts again
- **THEN** no room link from before leads to a room

### Requirement: Serve room links
The server SHALL answer a room link with the app's page, so that the app can join the room;
whether the room exists SHALL be the app's question to the server, not a status of the page.

#### Scenario: Open a room link
- **WHEN** a browser opens a room link
- **THEN** it receives the app's page

### Requirement: Room messages are checked
The server SHALL refuse a message about a room that is not valid JSON of a kind it knows, that
is larger than its limit, or that names a room that does not exist, with an error status, and
SHALL go on serving every room. It SHALL refuse with status 400 a message that holds a whole
number larger than 9,007,199,254,740,991 or smaller than -9,007,199,254,740,991, which a
browser cannot hold exactly. A room's board SHALL NOT grow beyond a size limit that is well
above what a drawn board needs.

#### Scenario: Broken message
- **WHEN** a client sends a message to a room that is not JSON
- **THEN** the server answers with an error status and the room's board is unchanged

#### Scenario: A number of hundreds of digits
- **WHEN** a client sends a change that sets a note's x to a whole number of 300 digits
- **THEN** the server refuses it with status 400, and no one in the room receives the change

### Requirement: Room pictures
The server SHALL take the pictures of a room's images from the people in it and give them to
everyone in the room, keeping them in memory with the room. A picture SHALL be named by the
SHA-256 hash of its bytes, and once taken it SHALL NOT change. When the server stops, the
pictures SHALL be gone with the rooms.

#### Scenario: Load a colleague's picture
- **WHEN** one person in a room puts a picture on the server and another asks for it by its name
- **THEN** the server gives the second person the same bytes

#### Scenario: A picture that does not match its name
- **WHEN** a client puts bytes under a name that is not their hash
- **THEN** the server refuses them with an error status and keeps nothing

### Requirement: Limits on room pictures
The server SHALL refuse a picture that is not a PNG or JPEG, that is larger than 4 MB
(4,194,304 bytes), whose header declares no width and height or more than 16,000,000 pixels, or
that would bring the pictures of its room above 100 MB (104,857,600 bytes), with an error status
that says which, and SHALL go on serving every room. The size SHALL be read from the header
without decoding the picture.

#### Scenario: Too large
- **WHEN** a client puts a 5 MB picture into a room
- **THEN** the server refuses it with an error status

#### Scenario: Too many pixels
- **WHEN** a client puts a PNG of a few kilobytes whose header declares 30,000 by 30,000 pixels
- **THEN** the server refuses it with an error status and keeps nothing

#### Scenario: The room is full
- **WHEN** a room's pictures add up to 99 MB and a client puts another picture of 2 MB
- **THEN** the server refuses it with an error status, and the room keeps its other pictures

### Requirement: Empty rooms expire
The server SHALL remove a room, with its board and its pictures, once nobody has been in it
for 24 hours, counted from the moment the last person left, or from the moment the room was
made if nobody ever joined. The command-line option `--empty-room-hours` SHALL set another
time. A room with someone in it SHALL NOT expire. The link of a removed room SHALL lead to no
room.

#### Scenario: A day after the call
- **WHEN** everyone leaves a room and someone opens its link 25 hours later
- **THEN** the server answers that there is no such room

#### Scenario: Back in time
- **WHEN** everyone leaves a room, someone joins it again 23 hours later, leaves after an hour, and opens the link again 23 hours after that
- **THEN** the room is there with its board each time

#### Scenario: A room nobody joined
- **WHEN** a room is made and nobody joins it for 24 hours
- **THEN** the room is gone

#### Scenario: A long call
- **WHEN** two people stay in a room for 30 hours
- **THEN** the room is there the whole time

#### Scenario: Another time
- **WHEN** the server starts with `--empty-room-hours 2`, and everyone leaves a room
- **THEN** the room is there after one hour and gone after two

### Requirement: A limit on the number of rooms
The server SHALL hold at most 100 rooms at a time; the command-line option `--max-rooms` SHALL
set another number. When a room is asked for at the limit, the server SHALL remove one room
with nobody in it, as "Which room gives way" says, and make the new one. When no room may be
removed, the server SHALL refuse the new room with status 503 and a message that says so, and
SHALL go on serving every room.

#### Scenario: An empty room gives way
- **WHEN** a server started with `--max-rooms 2` holds a room everyone left and a room with someone in it, and a third room is asked for
- **THEN** the third room is made, the room everyone left is gone, and the room with someone in it goes on

#### Scenario: The longest empty room goes first
- **WHEN** a server at its limit holds a room everyone left an hour ago and a room everyone left a minute ago, and a new room is asked for
- **THEN** the room left an hour ago is gone, and the room left a minute ago is there

#### Scenario: Every room in use
- **WHEN** a server started with `--max-rooms 2` holds two rooms with someone in each, and a third room is asked for
- **THEN** the server refuses it with status 503, and both rooms go on

### Requirement: A stream that does not keep up is closed
The server SHALL hold at most 8 MB of events (8,388,608 characters of their JSON) that wait
for one person's event stream, apart from its welcome, or more after a large welcome (see "A
slow line and a large board"). When more would wait, the server SHALL close that stream, drop what waited for
it, and go on serving everyone else. A stream the same person opens afterwards SHALL start
with the board as it is then; without one, the person SHALL leave the room as after closing
the page.

#### Scenario: A browser that stops reading
- **WHEN** Anna's browser stops reading its event stream, and Stefan goes on drawing until more than 8 MB of events wait for her
- **THEN** the server closes Anna's stream, and Stefan's stream goes on

#### Scenario: Connect again
- **WHEN** the server has closed Anna's stream, Stefan draws a rectangle, and Anna's browser opens a new stream
- **THEN** the new stream starts with a board that has the rectangle

#### Scenario: Never back
- **WHEN** the server has closed Anna's stream and her browser opens no new one
- **THEN** Stefan's stream says that Anna left

### Requirement: A room's malzeit version
A browser SHALL send the highest file format version it can draw, a whole number, when it
creates a room, joins or connects again, and with each batch of messages. A room SHALL keep
the highest number it has been sent. The server SHALL refuse a browser whose number is lower
with status 409, and SHALL accept any higher number. The server SHALL compare the numbers
only.

#### Scenario: An older browser joins
- **WHEN** a room was made by a browser that sent version 4, and a browser that sends version 3 opens its event stream
- **THEN** the server refuses the stream with status 409, and the room's people do not change

#### Scenario: The same version
- **WHEN** a room was made by a browser that sent version 3, and another browser that sends version 3 joins
- **THEN** the second browser gets the welcome with the board

### Requirement: A newer browser raises the room's version
When a browser joins with a number higher than the room's, the room SHALL take that number.
Everyone in the room with a lower number SHALL get an event that says the room uses a newer
malzeit, after which the server SHALL close their streams and they SHALL be out of the room
at once, before the newer browser gets its welcome.

#### Scenario: A newer browser joins
- **WHEN** Anna's browser, which sent version 3, is in a room, and Stefan joins with version 4
- **THEN** Anna's stream gets the event that the room uses a newer malzeit and then closes, Anna is out of the room, and Stefan's welcome lists only Stefan

#### Scenario: Anna's next message
- **WHEN** Anna was taken out of the room by a newer browser and her browser posts a message with version 3
- **THEN** the server refuses it with status 409

### Requirement: A page that sends no version
A request that carries no version comes from a malzeit older than this check. The server
SHALL answer its event stream and its messages with status 404, as for a room that is gone,
and SHALL refuse its new room with status 409. A version that is not a whole number from 1 to
2,147,483,647 SHALL be refused with status 400.

#### Scenario: A tab of malzeit 0.2.0
- **WHEN** a room exists and a page posts a batch to it with a client id and messages but no version
- **THEN** the server answers with status 404

#### Scenario: A new room without a version
- **WHEN** a page asks for a new room with objects but no version
- **THEN** the server refuses it with status 409, and no room is made

### Requirement: A change is applied once
The server SHALL apply a change of a person at most once, also when their browser sends it
again after they were out of the room. The room SHALL remember the change ids of the people
who left, at least 10,000 of them over all who left, and forget the ids of the person who left
first when it needs room for more.

#### Scenario: Back after a long drop
- **WHEN** the server applied Anna's move of a note, her stream and the answer to her POST were lost, she stayed away longer than the grace period, Stefan moved the note again, and Anna's browser connects again and sends her move again
- **THEN** the note stays where Stefan put it, and Anna's welcome lists her move as applied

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

### Requirement: Limits on a room's board
A room's board SHALL hold at most 20,000 objects, and one change SHALL hold at most 20,000
patches, unless the server was started with other numbers (see "Options for the board
limits"). The server SHALL refuse with status 413 a new room with more objects, a change with
more patches, and a change after which the board would hold more objects; of a refused change
it SHALL apply nothing, and it SHALL go on serving the room.

#### Scenario: A change too large
- **WHEN** a client sends a change of 20,001 patches
- **THEN** the server refuses it with status 413, and the room's board is unchanged

#### Scenario: A full board
- **WHEN** a room's board holds 19,999 objects and a client sends a change that adds two
- **THEN** the server refuses it with status 413, and the board still holds 19,999 objects

#### Scenario: A new room too large
- **WHEN** someone shares a board of 20,001 objects
- **THEN** the server refuses the new room with status 413

### Requirement: The work of a change
The time the server takes to apply a change SHALL grow with the number of its patches, not with
the number of objects on the board.

#### Scenario: Deleting everything at once
- **WHEN** a room's board holds 8,000 objects and a client sends one change that removes all of them, the last one first
- **THEN** the server applies it in well under a second, and the board is empty

### Requirement: Options for the board limits
The command-line option `--max-objects` SHALL set the most objects of a room's board, and
`--max-patches` the most patches of one change. Each SHALL take a whole number from 1 to
9,007,199,254,740,991; for any other value the server SHALL not start and SHALL say what the
option takes.

#### Scenario: A server with a smaller board
- **WHEN** the server was started with `--max-objects 100`, a room's board holds 99 objects, and a client sends a change that adds two
- **THEN** the server refuses it with status 413, and a change that adds one is taken

#### Scenario: A server with larger changes
- **WHEN** the server was started with `--max-patches 50000` and a client sends a change of 30,000 patches
- **THEN** the server takes it

#### Scenario: A value the server does not take
- **WHEN** the server is started with `--max-objects 0`, `--max-patches -5` or `--max-patches many`
- **THEN** it does not start and says that the option takes a whole number from 1

### Requirement: The welcome names the room's limits
The welcome a browser gets when it joins a room, and again after it connects again, SHALL name
the most objects of the room's board and the most patches of one change, as the server was
started with them.

#### Scenario: The limits in the welcome
- **WHEN** the server was started with `--max-objects 500 --max-patches 300` and a browser joins a room
- **THEN** its welcome names 500 objects and 300 patches

### Requirement: Which room gives way
A room nobody has joined yet SHALL NOT give way to a new room in the first 60 seconds after it
was made. Of the rooms with nobody in it that may give way, the server SHALL first remove a
room nobody ever joined, the one made first, and only when there is none the room that has
been empty longest. The server SHALL hold at most 10 rooms nobody has joined yet: a new room
beyond them SHALL take the place of one of them, as above, or be refused with status 503.

#### Scenario: A room just shared stays for its maker
- **WHEN** a server started with `--max-rooms 2` holds a room with someone in it and a room made 10 seconds ago that nobody has joined yet, and a third room is asked for
- **THEN** the server refuses it with status 503, and the maker of the second room joins it with its board

#### Scenario: After the minute
- **WHEN** a server started with `--max-rooms 2` holds a room with someone in it and a room made 61 seconds ago that nobody has joined, and a third room is asked for
- **THEN** the third room is made, and the room nobody joined is gone

#### Scenario: Rooms nobody joined go before used rooms
- **WHEN** a server at its limit holds a room everyone left an hour ago and a room made five minutes ago that nobody joined, and a new room is asked for
- **THEN** the room nobody joined is gone, and the room left an hour ago is there with its board

#### Scenario: A loop of new rooms
- **WHEN** a server at its limit holds only rooms that people used and left, and a client asks for new rooms in a loop without joining any
- **THEN** the first 10 new rooms take the places of the 10 rooms empty longest, the next ones are refused with status 503, and after a minute each new room takes the place of the oldest room of the loop, so that every other used room is there

#### Scenario: Ten rooms nobody joined
- **WHEN** a server far from its limit holds 10 rooms made in the last minute that nobody has joined, and another room is asked for
- **THEN** the server refuses it with status 503, and once someone joins one of the 10, the next room is made

### Requirement: A slow line and a large board
While an event stream is still taking its welcome, and afterwards until no more than 8 MB of
events wait for it, the most that may wait for it SHALL be the larger of 8 MB and the size of
the welcome.

#### Scenario: A slow line and a large board
- **WHEN** Anna joins a room whose welcome is 15 MB over a slow line, and while it is still being written to her, 10 MB of changes are made in the room
- **THEN** her stream stays open, and after the welcome she gets every change in order

#### Scenario: Behind after the welcome
- **WHEN** Anna has taken a welcome of 15 MB while 10 MB of changes waited, and her browser stops reading before fewer than 8 MB wait for her, and more changes are made until more than 15 MB wait
- **THEN** the server closes her stream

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

### Requirement: The short link of a room
On a server with short links on, the welcome SHALL tell each page in a room that they are, and
the server SHALL answer a page's request for the room's short link with a link from is.gd that
leads to the room. It SHALL fetch one short link for a room and keep it as long as the room,
whatever the number of requests, at the same time or later.

#### Scenario: Two people ask at the same time
- **WHEN** two pages in one room ask for its short link at the same time
- **THEN** both get the same short link, and is.gd was asked once

### Requirement: When is.gd gives no short link
The server SHALL wait a few seconds at most for is.gd to send something, and the changes of this
and of other rooms SHALL go on meanwhile. It SHALL follow no redirect and accept only an answer
that is an address `https://is.gd/<code>`. Without such an answer it SHALL tell the page that there
is no short link, and SHALL NOT ask is.gd for this room again within a minute.

#### Scenario: is.gd does not answer
- **WHEN** a page asks for the short link and is.gd does not answer in time
- **THEN** the page is told that there is none, and the changes drawn in the room meanwhile reached everyone

#### Scenario: An answer that is no short link
- **WHEN** is.gd answers with a redirect, an error or an address of another host
- **THEN** the page is told that there is no short link

### Requirement: The link a page may have shortened
The server SHALL have only the address shortened under which the asking page reached it: the
link's host and port SHALL be those of the request, which the server answers to (see "Only
requests meant for this server"), and its path exactly the room's own, `/r/<uuid>`, without a query
or a fragment. It SHALL refuse any other link, and one that leads only to the machine it is opened
on, such as `localhost`, with status 400, and a room that does not exist with status 404, without
asking is.gd.

#### Scenario: A link to another site
- **WHEN** a request asks to shorten `https://evil.example/r/<uuid>` with the UUID of a room
- **THEN** the server refuses it with status 400 and does not ask is.gd

#### Scenario: Another path
- **WHEN** a request asks to shorten the link of another room, or of a page that is no room
- **THEN** the server refuses it with status 400 and does not ask is.gd
