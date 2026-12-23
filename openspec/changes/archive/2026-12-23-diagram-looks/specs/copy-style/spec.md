# copy-style Delta

## ADDED Requirements

### Requirement: The look of a diagram in a style
The look of a diagram (see `mermaid-diagrams`) SHALL be one of the attributes of a style, for copying, for pasting
and in the list of parts. A diagram that takes a look SHALL be sized as when the look is chosen in the inspector.

#### Scenario: The look of a diagram goes along
- **WHEN** the user copies the style of a diagram in the look Mermaid and pastes it onto one in Board
- **THEN** the second has the look Mermaid, the size that gives it, and its own source
