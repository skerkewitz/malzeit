## ADDED Requirements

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
