# Spec Delta

## MODIFIED Requirements

### Requirement: Switch for live recognition
The toolbar SHALL have a switch that turns live shape recognition on and off, and the pen's tool option bar
(see "The tool option bar" in `tool-selection`) SHALL show the same switch: a
click on either SHALL change both. It SHALL look pressed while recognition is on and name what
it does when the pointer rests on it. Live recognition SHALL be off when malzeit is first used,
and the browser SHALL keep the choice for the next visit. The switch SHALL NOT change the active
tool.

#### Scenario: Off at first
- **WHEN** malzeit is used for the first time and the user draws a rough box with the pen
- **THEN** the board holds a stroke, not a rectangle

#### Scenario: Switched on
- **WHEN** the user clicks the switch
- **THEN** it looks pressed and the pen stays the active tool

#### Scenario: Kept for the next visit
- **WHEN** the user switches live recognition on and reloads the page
- **THEN** the switch looks pressed

#### Scenario: One switch in two places
- **WHEN** the pen is active and the user clicks the switch in the pen's tool option bar
- **THEN** the switch looks pressed in the bar and at the end of the toolbar
