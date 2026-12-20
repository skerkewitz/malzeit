## ADDED Requirements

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
