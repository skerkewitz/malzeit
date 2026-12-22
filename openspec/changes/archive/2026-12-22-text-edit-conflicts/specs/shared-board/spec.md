## ADDED Requirements

### Requirement: A text changed while it is open
When the text of a note, a shape or a text changes in the room while a person has it open for
writing, that person's field SHALL say at once who changed it, as "Anna changed this text",
and SHALL keep what the person has typed.

#### Scenario: Anna changes the note Stefan writes in
- **WHEN** Stefan has a note open and has typed "Tuesday", and Anna opens the same note, writes "Monday" and finishes
- **THEN** Stefan's field says "Anna changed this text" and still holds "Tuesday"

### Requirement: Asked before a text is replaced
When a person finishes writing and their text differs from both the text they opened and the
text the object has now, their text SHALL NOT replace the other one without asking. A dialog
SHALL name the other person and offer to keep the person's own text, the other text, or both;
Escape SHALL keep both. Until the person answers, the object SHALL show the other text. When
the person's text is the one they opened, or the same as the other text, nothing SHALL be
asked.

#### Scenario: Both write in the same note
- **WHEN** Anna and Stefan open the same note, Anna writes "Monday" and finishes, and Stefan then writes "Tuesday" and finishes
- **THEN** Stefan is asked whether to keep his text, Anna's or both, while the note says "Monday" on both boards

#### Scenario: Only looked
- **WHEN** Stefan opens a note, Anna changes its text meanwhile, and Stefan closes the note without typing
- **THEN** nothing is asked and the note keeps Anna's text

### Requirement: What keeping both and keeping one leave
Keeping both SHALL leave the object with the other text and add a copy of the object with the
person's text, to the right of it as a duplicate is placed (clipboard spec, "Duplicate").
Keeping one's own text SHALL set it on the object. Whatever else the person changed while
writing, such as a note's colour, SHALL be kept whatever they answer. Each answer SHALL be one step of
the person's undo history.

#### Scenario: Keep both
- **WHEN** Stefan is asked about the note of "Both write in the same note" and presses Escape
- **THEN** on both boards the note says "Monday" and a copy of it to its right says "Tuesday"

#### Scenario: Keep mine
- **WHEN** Stefan is asked about the note of "Both write in the same note" and keeps his text
- **THEN** on both boards the note says "Tuesday" and there is no copy
