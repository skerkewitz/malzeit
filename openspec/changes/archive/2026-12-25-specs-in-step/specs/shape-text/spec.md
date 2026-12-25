# Spec Delta

## MODIFIED Requirements

### Requirement: Markdown in a shape
A shape with Markdown on SHALL show its text formatted as `formatted-text` says, in its text size,
headings as much larger as in a note, and fitted as its text fit says. A text without marks, lists and links SHALL look the
same with Markdown on or off.

#### Scenario: A bold label
- **WHEN** the user writes "**API**" in a new rectangle and presses Escape
- **THEN** the rectangle shows "API" in bold in its middle, without the stars

#### Scenario: A link in a shape without fill
- **WHEN** a rectangle without fill shows the link "plan" to "https://example.com/plan", Select is active and the user Ctrl+clicks "plan"
- **THEN** "https://example.com/plan" opens in a new tab

#### Scenario: A growing shape with a link
- **WHEN** a rectangle grows with its text and the user writes "plan" as a link to an address of several lines and presses Escape
- **THEN** the rectangle is no taller than before writing, as "plan" fits it
