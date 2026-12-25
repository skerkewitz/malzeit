## MODIFIED Requirements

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
