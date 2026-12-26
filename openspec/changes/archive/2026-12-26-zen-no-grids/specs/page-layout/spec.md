## ADDED Requirements

### Requirement: No grids in Zen Mode
In Zen Mode the board's grid and the layout grids of frames SHALL NOT be drawn. That SHALL change no setting: the others in the room SHALL see
their grids as before, and after leaving the grids SHALL show as the board has them. On the viewing page they SHALL be drawn.

#### Scenario: The grids go and come back
- **WHEN** the board's grid is on, a frame has columns, and the user switches Zen Mode on and off
- **THEN** neither the grid nor the columns show in Zen Mode, both show after it, and nothing on the board has changed

#### Scenario: A grid that is off stays off
- **WHEN** the board's grid is off and the user switches Zen Mode on and off
- **THEN** no grid shows, in Zen Mode or after it

#### Scenario: The others keep their grids
- **WHEN** Anna and Stefan are in a room with the grid on, Tom looks at it on his phone, and Anna switches Zen Mode on
- **THEN** Stefan and Tom still see the grid, and Anna does not
