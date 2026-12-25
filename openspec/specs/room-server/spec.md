# room-server Specification

## Purpose

What the server does with rooms: it holds them in memory while it runs, checks and orders the
messages of the browsers in them, keeps their pictures, limits what a room and the server hold,
decides when a room goes, and gets a room its short link. What the people in a room see is in
`rooms` and `shared-board`.

## Requirements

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
The server SHALL hold at most 8 MB of events (8,388,608 characters of their JSON) that wait for one
person's event stream, not counting its welcome and the largest event, or more after a large welcome
(see "A slow line and a large board"). When more would wait, it SHALL close that stream, drop what
waited, and go on serving everyone else. A stream the same person opens afterwards SHALL start with the
board as it is then; without one, the person SHALL leave as after closing the page.

#### Scenario: A browser that stops reading
- **WHEN** Anna's browser stops reading its event stream, and Stefan goes on drawing until more than 8 MB of events wait for her besides the largest of them
- **THEN** the server closes Anna's stream, and Stefan's stream goes on

#### Scenario: Connect again
- **WHEN** the server has closed Anna's stream, Stefan draws a rectangle, and Anna's browser opens a new stream
- **THEN** the new stream starts with a board that has the rectangle

#### Scenario: Never back
- **WHEN** the server has closed Anna's stream and her browser opens no new one
- **THEN** Stefan's stream says that Anna left

#### Scenario: A change as large as a board
- **WHEN** Anna and Stefan are in a room, and Stefan sends a change of 19 MB
- **THEN** both get it on the streams they have open, and neither stream is closed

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
The server SHALL apply a change of a person at most once for as long as the room remembers its id,
also when their browser sends it again after they were out of the room. The room SHALL remember the
last 1,000 change ids of each person. Of the people who left it SHALL remember at most 10,000 over all,
and forget all ids of the person who left first when there are more.

#### Scenario: Back after a long drop
- **WHEN** the server applied Anna's move of a note, her stream and the answer to her POST were lost, she stayed away longer than the grace period, Stefan moved the note again, and Anna's browser connects again and sends her move again
- **THEN** the note stays where Stefan put it, and Anna's welcome lists her move as applied

### Requirement: Limits on a room's board
A room's board SHALL hold at most 20,000 objects, and one change SHALL hold at most 40,000
patches, unless the server was started with other numbers (see "Options for the board
limits"). The server SHALL refuse with status 413 a new room with more objects, a change with
more patches, and a change after which the board would hold more objects; of a refused change
it SHALL apply nothing, and it SHALL go on serving the room.

#### Scenario: A change too large
- **WHEN** a client sends a change of 40,001 patches
- **THEN** the server refuses it with status 413, and the room's board is unchanged

#### Scenario: A full board
- **WHEN** a room's board holds 19,999 objects and a client sends a change that adds two
- **THEN** the server refuses it with status 413, and the board still holds 19,999 objects

#### Scenario: A new room too large
- **WHEN** someone shares a board of 20,001 objects
- **THEN** the server refuses the new room with status 413

#### Scenario: A full board in place of a full board
- **WHEN** a room's board holds 20,000 objects and a client sends one change that removes them all and adds 20,000 others
- **THEN** the server takes it, and the board holds the 20,000 new objects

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
events wait for it, the most that may wait for it SHALL be at least the size of the
welcome. A line that takes the welcome, or a large change, slowly but steadily SHALL NOT be cut off for
the time that takes.

#### Scenario: A slow line and a large board
- **WHEN** Anna joins a room whose welcome is 15 MB over a slow line, and while it is still being written to her, 10 MB of changes are made in the room
- **THEN** her stream stays open, and after the welcome she gets every change in order

#### Scenario: Behind after the welcome
- **WHEN** Anna has taken a welcome of 15 MB while 10 MB of changes waited, and her browser stops reading before fewer than 8 MB wait for her, and more changes are made until more than 15 MB wait
- **THEN** the server closes her stream

#### Scenario: Longer than the timeout
- **WHEN** Anna's line takes 12 MB of welcome steadily, and needs three times as long as a connection may stand still
- **THEN** she gets the whole welcome, and her stream stays open

### Requirement: The short link of a room
On a server with short links on (see "The options for short links" in `server`), the welcome SHALL
tell each page in a room that they are, and the server SHALL answer a page's request for the room's short link with a link from is.gd that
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
link's host and port SHALL be those of the request (see "Only requests meant for this server" in
`server`), and its path exactly the room's own, `/r/<uuid>`, without a query or a fragment. It SHALL refuse any other link, and one that leads only to the machine it is opened
on, such as `localhost`, with status 400, and a room that does not exist with status 404, without
asking is.gd.

#### Scenario: A link to another site
- **WHEN** a request asks to shorten `https://evil.example/r/<uuid>` with the UUID of a room
- **THEN** the server refuses it with status 400 and does not ask is.gd

#### Scenario: Another path
- **WHEN** a request asks to shorten the link of another room, or of a page that is no room
- **THEN** the server refuses it with status 400 and does not ask is.gd

### Requirement: A picture of the board for a participant
A participant of a room SHALL be able to ask for a picture of the board. The server SHALL pass the question to one page
in the room, and that page's picture to the participant who asked and to nobody else. It SHALL take a picture only from a page it
asked, and SHALL drop any other without an error. Everyone else in the room SHALL be told who got a picture. The server
SHALL keep no picture once it is passed on, and none for a participant who has gone.

#### Scenario: Asked and answered
- **WHEN** an agent, Stefan and Anna are in a room, the agent asks for a picture, and the page the server asked sends one
- **THEN** the agent gets the picture, and Stefan and Anna are told that the agent looked

#### Scenario: A page that was not asked
- **WHEN** the server asked Stefan's page and Anna's page sends a picture for the same question
- **THEN** the agent gets nothing from Anna's page, and gets Stefan's picture when it comes

#### Scenario: Not in the room
- **WHEN** a client that is not in the room asks for a picture
- **THEN** the server refuses it with status 403, and no page is asked

### Requirement: Which tab draws
The server SHALL ask only pages that said on joining that they can draw a picture, and first the one whose user was
active last. When a page has not answered within 8 seconds, has gone, or says that it cannot, the server SHALL
ask the next one, three at most, and SHALL still take a late picture until the question is over. When no page is left, it
SHALL tell the participant who asked, and SHALL tell apart that there was no page to ask and that none answered.

#### Scenario: The active page first
- **WHEN** Stefan and Anna have the room open, Anna moved her pointer last, and an agent asks for a picture
- **THEN** the server asks Anna's page

#### Scenario: A page closes midway
- **WHEN** the server has asked Anna's page and she closes it before it answered
- **THEN** the server asks Stefan's page at once

#### Scenario: A page that hangs
- **WHEN** the page the server asked does not answer within 8 seconds
- **THEN** the server asks the next page

#### Scenario: Only older pages
- **WHEN** the only page in the room is of a malzeit that cannot draw pictures for others
- **THEN** the server asks nobody and says at once that there is no page to ask

### Requirement: Limits on pictures of the board
The server SHALL refuse with an error status a picture that is no PNG, is larger than 2 MB (2,097,152 bytes) or has a
side longer than 1568 pixels. It SHALL refuse with status 429 a question from a participant whose last one is still open,
a fifth open question in a room, and more than 30 questions in a room within a minute. A question for a selection (see "A person's
selection for a participant") SHALL count as one for a picture does.

#### Scenario: Asked in a loop
- **WHEN** a participant asks for 31 pictures within a minute, each after the one before was answered
- **THEN** the server refuses the last one with status 429, and takes a question again a minute after the first

#### Scenario: Two at once
- **WHEN** a participant asks for a second picture before the first has come
- **THEN** the server refuses the second with status 429, and the first still comes

#### Scenario: A picture and a selection at once
- **WHEN** a participant asks for a person's selection before the picture it asked for has come
- **THEN** the server refuses the second question with status 429, and the picture still comes

### Requirement: The size of a request
The server SHALL take a request with a new room or with messages of up to 24 MB (25,165,824 bytes): a
board of 20 MB, the largest a room holds, and what a change that puts it in place of another board
needs besides. It SHALL refuse a larger one with status 413 after reading and dropping it, up to 100 MB, so that the
sender gets the answer. Of requests above 4 MB, the server SHALL read the JSON and apply it for one at
a time, and SHALL NOT hold up smaller requests for that long.

#### Scenario: A board close to the limit replaces another
- **WHEN** a room's board has 19 MB, and a client sends one change that removes all of it and adds another 19 MB
- **THEN** the server takes it, and everyone in the room gets it as one change

#### Scenario: A request above the limit
- **WHEN** a client sends 25 MB to a room
- **THEN** it gets the answer 413, and the room's board is unchanged

#### Scenario: Two large requests at once
- **WHEN** two clients send changes of 10 MB at the same time, and a third sends a small one
- **THEN** the two are applied one after the other, and the small one does not wait for both

### Requirement: A refusal says why for programs
When the server refuses a new room or a change for its size, the answer SHALL carry, besides the
status and the text for people, the header `Malzeit-Refusal` with one of these words:
`request-too-large` for a request above its limit, `too-many-patches`, `too-many-objects`, and
`board-too-large` for a board above 20 MB.

#### Scenario: Why a change is refused
- **WHEN** a client sends a change that adds one object too many, and then a request of 25 MB
- **THEN** both are refused with status 413, the first with `too-many-objects`, the second with `request-too-large`

### Requirement: Why there is no room for programs
When the server refuses a new room because it has no free one, the header `Malzeit-Refusal` SHALL be
`rooms-in-use` when every room the server can hold has someone in it, and `rooms-waiting` when a room
nobody has joined yet has to be joined or to grow a minute old before there is place for another (see
"Which room gives way").

#### Scenario: Why there is no room
- **WHEN** a server started with `--max-rooms 2` holds a room with someone in it and a room made just now that nobody has joined, a new room is asked for, someone joins the second room, and a new room is asked for again
- **THEN** both are refused with status 503, the first with `rooms-waiting`, the second with `rooms-in-use`

### Requirement: A person's selection for a participant
A participant of a room SHALL be able to ask what one other person in it has selected. The server SHALL pass the question to that person's
page alone, and the ids that page answers with to the participant who asked and to nobody else. It SHALL tell the
person whose selection it is, and nobody else in the room, that this participant asked. The server SHALL keep none of the ids.

#### Scenario: Only the one person is asked and told
- **WHEN** an agent, Stefan and Anna are in a room and the agent asks for Stefan's selection
- **THEN** the server asks Stefan's page, the agent gets the ids from it, Stefan is told that the agent asked, and Anna gets no message at all

### Requirement: Whose page tells a selection
The server SHALL ask only a page that said on joining that it can tell its selection. When there is no such page, or the page has gone
or has not answered within 8 seconds, it SHALL tell the participant who asked, and SHALL tell these two cases apart. It SHALL take
an answer only from the page it asked and drop any other without an error. An answer with more ids than the board may
hold objects SHALL be refused with status 413.

#### Scenario: Another page answers
- **WHEN** the server asked Stefan's page and Anna's page answers the same question
- **THEN** the agent gets nothing from Anna's page, and gets Stefan's selection when it comes

#### Scenario: The person's page does not answer
- **WHEN** the page of the person does not answer within 8 seconds, or closes before it did
- **THEN** the participant who asked is told that there was no answer, and no other page is asked

#### Scenario: A page that cannot tell its selection
- **WHEN** a participant asks for the selection of somebody who has left, or whose page is of an older malzeit
- **THEN** the server asks nobody and says at once that there is no page to ask

### Requirement: Limits on the trail of the laser pointer
A presence SHALL carry at most 8 pieces of trails of the laser pointer with 500 points together. The server SHALL refuse one with more with
status 413, and one whose pieces are not of the right shape with status 400. It SHALL pass on only what belongs to a trail, SHALL NOT keep
it, and SHALL NOT send it to a person who joins later or comes back.

#### Scenario: Too many points
- **WHEN** a client sends a presence with 501 points of a trail
- **THEN** the server refuses it with status 413, and no one in the room receives it

#### Scenario: A trail is not kept
- **WHEN** Anna sends a piece of a trail and Tom joins the room after that
- **THEN** those who were in the room got it, and Tom gets nothing of it
