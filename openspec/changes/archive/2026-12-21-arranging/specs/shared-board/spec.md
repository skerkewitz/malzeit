# shared-board Delta

## ADDED Requirements

### Requirement: Arranging in a room
Groups, locks and the drawing order SHALL be the same on every board of a room. Each SHALL count as
one property of an object, so that arranging and other changes to the object are both kept, and of
two that meet, the last wins. A lock holds for everyone, and everyone MAY unlock.

#### Scenario: Both bring something to the front
- **WHEN** Anna brings one shape to the front while Stefan brings another to the front
- **THEN** both boards show the same one of the two on top

#### Scenario: Locked by someone else
- **WHEN** Anna locks a note and Stefan drags it
- **THEN** the note stays where it is on both boards, and Stefan can unlock it

#### Scenario: Grouped while moved
- **WHEN** Anna drags a note while Stefan groups it with a rectangle
- **THEN** on both boards the note is where Anna put it and in a group with the rectangle
