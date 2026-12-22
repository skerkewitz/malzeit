## MODIFIED Requirements

### Requirement: Markdown in a text
A text with Markdown on SHALL show its text formatted as `formatted-text` says, aligned left. Its lines
SHALL break only where typed. A text without marks, lists and links SHALL look the same with Markdown
on or off.

#### Scenario: A bold word in a text
- **WHEN** the user writes "ship **today**" with the text tool and presses Escape
- **THEN** the text shows "ship today" with "today" bold, without the stars

#### Scenario: A list in a text
- **WHEN** the user writes "- a" with the text tool, presses Enter and types "b"
- **THEN** the field shows "- a" and "- b" on two lines, and after Escape the text shows two bullets

## REMOVED Requirements

### Requirement: Markdown switch for texts
**Reason**: One switch, stated once for every object with text (ADR-6HPH4WQX).
**Migration**: Stated in "Markdown switch" in `formatted-text`, with its scenarios.

### Requirement: Ticking a box in a text
**Reason**: It said the same as the rule for notes (ADR-6HPH4WQX).
**Migration**: Stated in "Ticking a box" and "Which boxes can be ticked" in `formatted-text`, with its scenarios.
