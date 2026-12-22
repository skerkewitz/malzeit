## ADDED Requirements

### Requirement: Markdown notes in an SVG
The text of a note with Markdown on SHALL be in an SVG formatted as on the board: each bold,
italic or code piece as SVG text in its weight, style or font, without the marks, and its
bullets, boxes and strikethrough lines drawn as shapes. A PNG SHALL show it as the board does.

#### Scenario: A Markdown note in an SVG
- **WHEN** the user exports a note with Markdown on and the text "ship **today**" as SVG
- **THEN** the file holds "today" as bold text and "ship" as text, and no stars
