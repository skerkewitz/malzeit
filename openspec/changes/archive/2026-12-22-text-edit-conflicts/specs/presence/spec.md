## ADDED Requirements

### Requirement: Who is writing
While a person writes in a note, in a shape's text, in a text or in a frame's name, everyone
else in the room SHALL see that object outlined in that person's colour, with their name at its
top left corner, the same size at every zoom. The outline SHALL follow the object when it moves and SHALL
disappear when the person finishes writing or leaves the room. It SHALL NOT keep anyone from
selecting, moving or writing in the object. A person SHALL NOT see this outline for their own
writing.

#### Scenario: Anna sees Stefan writing
- **WHEN** Stefan opens a note and types in it
- **THEN** Anna sees the note outlined in Stefan's colour with "Stefan" at its corner

#### Scenario: Stefan finishes
- **WHEN** Stefan, writing in a note, presses Escape
- **THEN** Anna no longer sees the outline, and she sees Stefan's text in the note
