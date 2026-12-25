## ADDED Requirements

### Requirement: Choosing Line or Arrow again
Choosing Line or Arrow SHALL set the heads of new connectors each time, also when it was chosen before or the
connector tool is active with it already. Its key, its place in the tool's row and the tool's button SHALL all count as
choosing. Heads picked after that SHALL hold until Line or Arrow is chosen again.

#### Scenario: Choosing Arrow again
- **WHEN** the connector tool is active with Arrow, the user picks no head for the end, draws a connector, presses `A` and draws another
- **THEN** the first connector has no head, and the second an open arrow at its end
