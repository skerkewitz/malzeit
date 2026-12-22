## ADDED Requirements

### Requirement: Links in an SVG
A link in a note with Markdown on SHALL be a link in an SVG, to the same address and opening in a
new tab, so that a browser showing the file opens it on a click. Only the addresses that are
links on the board SHALL be written as links.

#### Scenario: A link in an SVG
- **WHEN** the user exports a note with Markdown on and the text "[plan](https://example.com/plan)" as SVG
- **THEN** the file holds "plan" as text inside a link to "https://example.com/plan"
