## ADDED Requirements

### Requirement: Long lines of code in the inspector
Below the Markdown switch the inspector SHALL show for the selected notes, shapes and connectors whether
long lines of code wrap (see "Long lines of code" in `formatted-text`), as two buttons, Wrap and Cut off,
while one of them shows a code block. The one they share SHALL be pressed, and neither when they differ.
The quick bar SHALL NOT show it.

#### Scenario: The switch for long lines
- **WHEN** the user selects a note without a code block, and then two notes with one, of which one cuts its lines off
- **THEN** the inspector shows no Wrap and Cut off for the first, and for the two both with neither pressed, and picking Cut off sets both notes
