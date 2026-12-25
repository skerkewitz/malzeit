## ADDED Requirements

### Requirement: Angles and hole in the inspector
While arcs are selected, the Shape group SHALL have fields for the start and the end of the arc in degrees, and, while one of them has a
fill, one for the hole in percent of the radius, up to 99. A number outside 0 to 360 SHALL count as the angle it stands for on the clock. What
differs between the arcs SHALL show as "Mixed". For new arcs the fields SHALL NOT show.

#### Scenario: Type an angle
- **WHEN** an arc is selected and the user types -90 as its start
- **THEN** it starts at 270°, and the field says so

#### Scenario: The hole comes with the fill
- **WHEN** an arc without a fill is selected and the user picks a fill
- **THEN** the field for the hole appears, with 0

#### Scenario: Arcs that differ
- **WHEN** two arcs with different ends are selected and the user types an end
- **THEN** the field had shown "Mixed", and both have that end

### Requirement: Ends in the inspector
The inspector SHALL offer Round and Flat after the style in the group Outline or Line, only while something selected, or a new
object of the active tool, has an end to show as either: an arc without a fill that is not a full ring, or a connector with an end without a
head, neither of them dotted.

#### Scenario: The ends come and go
- **WHEN** a line is selected and the user makes it dotted, and then solid with a head at each end
- **THEN** the choice is there at first, and gone after each of the two

#### Scenario: No ends for a pie piece
- **WHEN** an arc is selected and the user picks a fill
- **THEN** the choice of ends is gone
