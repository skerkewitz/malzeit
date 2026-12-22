## ADDED Requirements

### Requirement: Connector texts in an export
A PNG and an SVG SHALL show a connector's texts and the gap in its line as the board does, and the
image SHALL be large enough for the texts. In an SVG the texts SHALL be text, formatted as those of
shapes are (see "Markdown shapes and texts in an SVG"), and nothing SHALL be drawn in the gap, so that
a transparent export stays transparent there.

#### Scenario: A labelled arrow in an SVG
- **WHEN** the user exports an arrow with "**reads**" on its line and "n" at its end as SVG with a transparent background
- **THEN** the file holds "reads" in bold and "n" as text, and the arrow's line in two parts
