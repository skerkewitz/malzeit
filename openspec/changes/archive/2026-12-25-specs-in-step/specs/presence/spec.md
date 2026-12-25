# Spec Delta

## MODIFIED Requirements

### Requirement: Who is writing
While a person writes in a note, a text, the text of a shape or a connector, or a frame's name, everyone
else in the room SHALL see that object outlined in that person's colour, with their name at its
top left corner, as large at every zoom. The outline SHALL follow the object when it moves and SHALL
disappear when the person finishes writing or leaves the room. It SHALL NOT keep anyone from
selecting, moving or writing in the object. A person SHALL NOT see this outline for their own
writing.

#### Scenario: Anna sees Stefan writing
- **WHEN** Stefan opens a note and types in it
- **THEN** Anna sees the note outlined in Stefan's colour with "Stefan" at its corner

#### Scenario: Stefan finishes
- **WHEN** Stefan, writing in a note, presses Escape
- **THEN** Anna no longer sees the outline, and she sees Stefan's text in the note

#### Scenario: Stefan writes on an arrow
- **WHEN** Stefan opens the text on an arrow's line and types in it
- **THEN** Anna sees the arrow outlined in Stefan's colour until he presses Escape
