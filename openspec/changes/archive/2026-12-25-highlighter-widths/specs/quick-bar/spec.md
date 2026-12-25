## ADDED Requirements

### Requirement: The line on the width button
The button that opens the width control, in the quick bar and in the tool option bars, SHALL show a line as thick as fits, thicker for a larger width up to a limit. For the
highlighter and for marks alone each of their stops SHALL show another thickness, and the line SHALL stay inside the button at every width.

#### Scenario: The stops of the highlighter on the button
- **WHEN** the highlighter is active and the user goes from its first stop to its last
- **THEN** the line on the button gets thicker with each one and is never higher than the button
