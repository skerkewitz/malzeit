## ADDED Requirements

### Requirement: Long lines of code in a text
In a text with a width long lines of code SHALL wrap or be cut off at that width as in a note (see "Long lines of
code"). In a text without a width no line SHALL wrap or be cut off.

#### Scenario: Code in a text with a width
- **WHEN** a text with a width shows a line of code longer than that, and the user picks Cut off in the inspector
- **THEN** the line, which went on below before, is one line that ends at the edge of its background
