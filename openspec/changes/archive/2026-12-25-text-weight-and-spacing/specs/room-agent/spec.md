## ADDED Requirements

### Requirement: Weights and letter spacing from the tool
The tool SHALL take `weight` as `medium`, `semibold` or `regular` and `letterSpacing` as a share of the text size from -0.05 to 0.5, for
texts and shapes alone, and refuse anything else. Its estimates of sizes SHALL count both.

#### Scenario: An agent adds a section title
- **WHEN** the agent adds a semibold text with a `letterSpacing` of 0.12, and one with the weight 600
- **THEN** the first is on the board with both and its estimate is as wide as the app shows it, and the second is refused with the weights there are
