# laser-pointer Specification

## Purpose

Circling or underlining something on the board while explaining it, as with a laser pointer in a presentation: everyone in the room
sees it, and nothing of it stays.

## Requirements

### Requirement: Draw a trail
Dragging with the laser pointer SHALL draw a trail that follows the pointer, and a click a dot. Its width on the screen SHALL be the
same at every zoom. In a room it SHALL have the colour the person's pointer has for the others, and without a room a clear red. The mouse
pointer SHALL be a dot in the same colour. The laser pointer SHALL stay active after a drag, and SHALL have neither a tool option bar nor settings in the inspector.

#### Scenario: Circle something
- **WHEN** the user presses `K` and drags around a rectangle
- **THEN** a red trail lies around it, and the laser pointer is still active

#### Scenario: As wide at every zoom
- **WHEN** the user draws a trail at 100% and another at 400%
- **THEN** both are as wide on the screen

#### Scenario: Nothing to set
- **WHEN** the laser pointer is active
- **THEN** no tool option bar shows, and the inspector has no settings for it

### Requirement: The trail fades by itself
Once the button is up, a trail SHALL begin to fade about a second after its end was drawn and be gone about a second later, from its
start to its end. While the button is held, each point SHALL stay for about three seconds before it fades, so that a circle is seen
whole when it closes. Picking another tool SHALL NOT change how a trail fades.

#### Scenario: Gone by itself
- **WHEN** the user draws a trail, lets go and waits
- **THEN** its start is gone before its end, and then nothing of it is left

#### Scenario: A circle while the button is held
- **WHEN** the user draws a circle in two seconds and still holds the button
- **THEN** all of the circle shows

#### Scenario: Another tool while it fades
- **WHEN** the user draws a trail and presses `P` at once
- **THEN** the trail still shows, and then fades

### Requirement: The trail is never on the board
A trail SHALL NOT be an object. It SHALL NOT be saved, exported, copied, a step in the history or an unsaved change, and SHALL NOT show in a picture of
the board for an agent or on the overview map. The laser pointer SHALL change nothing on the board, and SHALL draw over locked objects as over others.

#### Scenario: Nothing is left behind
- **WHEN** the user draws a trail over a locked rectangle, and then undoes, copies everything and exports the board
- **THEN** the board has only the rectangle, undo took back what was done before the trail, and neither the picture nor the overview map shows a trail

#### Scenario: No trail in the agent's picture
- **WHEN** an agent asks for a picture of the board while Stefan draws a trail
- **THEN** the picture shows the board without the trail

### Requirement: The others see the trail
Everyone in the room SHALL see a person's trail as it is drawn, at the same place on the board, in that person's colour, and fading as it does for them. This SHALL
include people in Zen Mode and on the viewing page. The trail SHALL travel with the pointer, in no more messages than a pen stroke takes. A person who joins, or
whose connection comes back, SHALL NOT see what was drawn before.

#### Scenario: Anna sees the circle
- **WHEN** Stefan draws a circle around a note with the laser pointer, while Anna is in Zen Mode and Tom on his phone
- **THEN** both see the circle around the note in Stefan's colour, and after he lets go it fades for them too

#### Scenario: Join while a trail is drawn
- **WHEN** Stefan holds the button after drawing a line with the laser pointer, Anna joins the room, and he draws on
- **THEN** Anna sees only what he draws from then on

### Requirement: Escape with the laser pointer
Escape during a drag SHALL take the trail away at once, for everyone, with the laser pointer still active. After that Escape SHALL do as `giving-up` says.

#### Scenario: Give up a trail
- **WHEN** Stefan presses Escape while he draws a trail, lets go and presses Escape again
- **THEN** the trail is gone for him and for Anna at the first press, and Select is active after the second

#### Scenario: Give up a trail in Zen Mode
- **WHEN** the user presses Escape while drawing a trail in Zen Mode, lets go and presses Escape again
- **THEN** the trail is gone at the first press with Zen Mode and the laser pointer still on, and the second leaves Zen Mode

### Requirement: The laser pointer in Zen Mode
Zen Mode SHALL begin with the laser pointer on, whatever tool was active before. While it is on, a drag with the left button SHALL draw a trail and not move
the view; the wheel, Space and the middle button SHALL move the view as before. The mouse pointer SHALL show that it is on. `K` SHALL switch
between the laser pointer and panning with the left button. The board SHALL stay read-only. The viewing page SHALL have no laser pointer.

#### Scenario: Point in Zen Mode
- **WHEN** the pen is active, and the user switches Zen Mode on and drags
- **THEN** the mouse pointer is a dot, a trail shows, the view stays, and nothing is added to the board

#### Scenario: Move the view while pointing
- **WHEN** the laser pointer is on in Zen Mode, and the user turns the wheel, drags with the middle button and drags with Space held
- **THEN** the view zooms and moves each time

#### Scenario: Back to panning
- **WHEN** the pen is active, and the user switches Zen Mode on, presses `K`, drags and presses Escape
- **THEN** the drag moves the view, and Escape leaves Zen Mode with the pen active

#### Scenario: Open a link with the laser pointer
- **WHEN** the laser pointer is on in Zen Mode and the user Ctrl+clicks a link in a note
- **THEN** the address opens in a new tab, and no trail shows

#### Scenario: No laser pointer on a phone
- **WHEN** the laser pointer was the active tool and the page becomes the viewing page, as on a tablet whose mouse is taken away
- **THEN** a drag with the mouse moves the view, and no trail shows

### Requirement: The laser pointer before and after Zen Mode
After leaving Zen Mode, the tool SHALL be the one that was active before, whatever was switched in it. That `K`
switched to panning SHALL NOT be remembered for the next time.

#### Scenario: Zen Mode with the laser pointer active
- **WHEN** the laser pointer is active and the user presses `Z`, drags, presses `K` and leaves Zen Mode
- **THEN** a trail shows, the view stays, and the laser pointer is active after leaving

#### Scenario: The laser pointer is on again the next time
- **WHEN** the user goes to panning with `K` in Zen Mode, leaves it, switches it on again and drags
- **THEN** a trail shows and the view stays
