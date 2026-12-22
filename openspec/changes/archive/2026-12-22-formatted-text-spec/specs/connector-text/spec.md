## MODIFIED Requirements

### Requirement: Markdown in a connector's texts
A connector with Markdown on SHALL show its texts formatted as `formatted-text` says, laid out as in a
centred shape (see "Lists in a centred shape" in `shape-text`). A text without marks, lists and links
SHALL look the same with Markdown on or off. A text that is only the mark of a list item, such as "*", SHALL show
as typed.

#### Scenario: A bold word on an arrow
- **WHEN** the user writes "**reads**" on a new arrow and presses Escape
- **THEN** the arrow shows "reads" in bold, without the stars

#### Scenario: A star at an end
- **WHEN** the user writes "*" as the text at the end of a new arrow
- **THEN** the arrow shows "*" at its end, not a bullet

### Requirement: Links and boxes in a connector's texts
A link in a connector's text SHALL open as any other (see "Opening a link" in `formatted-text`).
A checklist's box in a connector's text SHALL be drawn but SHALL NOT be ticked by a click.

#### Scenario: A link on an arrow
- **WHEN** an arrow shows "plan" from "[plan](https://example.com/plan)" on its line, Select is active and the user Ctrl+clicks "plan"
- **THEN** a new tab opens with that address

#### Scenario: A box on an arrow
- **WHEN** an arrow's text is "- [ ] slides" and the user Ctrl+clicks the box
- **THEN** the box stays empty

## REMOVED Requirements

### Requirement: Markdown switch for connectors
**Reason**: One switch, stated once for every object with text (ADR-6HPH4WQX).
**Migration**: Stated in "Markdown switch" in `formatted-text`, with its scenarios.
