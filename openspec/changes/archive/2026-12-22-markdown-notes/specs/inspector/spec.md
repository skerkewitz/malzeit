## ADDED Requirements

### Requirement: Markdown switch in the inspector
With only notes selected, and while the note tool is active, the inspector SHALL show the
Markdown switch of `sticky-notes` below the note colours, as two buttons, Markdown and Plain.
The one the notes share, or the one for new notes, SHALL be pressed, and neither when the
selected notes differ. The quick bar SHALL NOT show it.

#### Scenario: The note tool shows Markdown
- **WHEN** the note tool is active after the page loads
- **THEN** the inspector shows Markdown pressed below the note colours

#### Scenario: A plain and a Markdown note selected
- **WHEN** the user selects a note with Markdown on and one with it off
- **THEN** the inspector shows Markdown and Plain with neither pressed, and picking Markdown turns it on for both
