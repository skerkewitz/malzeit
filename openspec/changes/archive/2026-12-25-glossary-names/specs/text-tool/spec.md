# Spec Delta

## MODIFIED Requirements

### Requirement: Headings in a text
The size of a text with Markdown on SHALL be that of its body; headings SHALL be as much larger as in
a note (see "The size of headings" in `formatted-text`). The text SHALL take up the room of its formatted lines for selecting, aligning and
connectors, and resizing it SHALL scale all of them.

#### Scenario: A heading in a text
- **WHEN** the user writes "# Plan" and "ship" on two lines of a text of size 24 and presses Escape
- **THEN** "Plan" is bold and larger than "ship", "ship" has the size 24, and the selection border of the text encloses both lines
