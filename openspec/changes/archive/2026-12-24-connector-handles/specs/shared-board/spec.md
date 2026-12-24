## MODIFIED Requirements

### Requirement: Ticks that meet another change of the text
In a room, ticking or unticking a box SHALL change only that box. When someone else changes the
text of the same object at about the same time, once both changes have reached everyone, the object
SHALL hold the other person's text with the box as the person set it. When the box's line is no
longer in that text, or the object has no text any more, the tick SHALL do nothing. Each of a connector's three texts
SHALL count by itself.

#### Scenario: Two people tick different boxes
- **WHEN** a note lists "slides" and "room" with empty boxes, and Anna ticks "slides" while Stefan ticks "room"
- **THEN** both boxes are ticked on both boards

#### Scenario: Two people tick in a shape or a text
- **WHEN** a rectangle or a text lists "slides" and "room" with empty boxes, and Anna ticks "slides" while Stefan ticks "room"
- **THEN** both boxes are ticked on both boards

#### Scenario: The line is gone
- **WHEN** Anna ticks "slides" while Stefan takes that line out of the note
- **THEN** the note has Stefan's text on both boards

#### Scenario: The shape's text is gone
- **WHEN** Anna ticks a box in a rectangle while Stefan deletes all of its text
- **THEN** the rectangle has no text on both boards

#### Scenario: Two people tick on an arrow
- **WHEN** the text at the end of an arrow lists "slides" and "room" with empty boxes, and Anna ticks "slides" while Stefan ticks "room"
- **THEN** both boxes are ticked on both boards
