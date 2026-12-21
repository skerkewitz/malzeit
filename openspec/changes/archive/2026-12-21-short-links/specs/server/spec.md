# Spec Delta

## MODIFIED Requirements

### Requirement: No requests to the outside
Neither the server nor the app it serves SHALL make requests to any host other than the
server itself (ADR-6HK9Y204). The one exception is the server's request for a room's short link,
on a server started with the options for it (see "The options for short links"); the app
SHALL NOT make requests to another host even then.

#### Scenario: Load the app
- **WHEN** a browser loads the app
- **THEN** every request the page makes goes to the server it was loaded from

## ADDED Requirements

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
