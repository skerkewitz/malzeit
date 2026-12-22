# Spec Delta

## ADDED Requirements

### Requirement: Ticks that meet another change of the text
In a room, ticking or unticking a box SHALL change only that box. When someone else changes the
text of the same note at about the same time, once both changes have reached everyone, the note
SHALL hold the other person's text with the box as the person set it. When the box's line is no
longer in that text, the tick SHALL do nothing.

#### Scenario: Two people tick different boxes
- **WHEN** a note lists "slides" and "room" with empty boxes, and Anna ticks "slides" while Stefan ticks "room"
- **THEN** both boxes are ticked on both boards

#### Scenario: The line is gone
- **WHEN** Anna ticks "slides" while Stefan takes that line out of the note
- **THEN** the note has Stefan's text on both boards
