# key-hints

## MODIFIED Requirements

### Requirement: Who sees the keys
The line SHALL be a part of the page and not of the board: it SHALL NOT be in exports or show for others in a room. An action by
touch, the viewing page and Zen Mode (see `page-layout`) SHALL show none.

#### Scenario: In a room
- **WHEN** Anna is drawing a rectangle in a room with Stefan
- **THEN** the line shows for Anna and not for Stefan

#### Scenario: Crop by touch
- **WHEN** the user opens cropping by touch
- **THEN** no line shows

#### Scenario: Keys and the viewing page
- **WHEN** a polygon is being drawn and the browser reports a finger as the main input
- **THEN** the viewing page shows without the line
