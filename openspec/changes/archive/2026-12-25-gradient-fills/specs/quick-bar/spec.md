## ADDED Requirements

### Requirement: The fill of a gradient in the quick bar
For a shape with a gradient the quick bar's fill SHALL show and set the first colour and leave the rest of the gradient as it is. No fill SHALL take the
gradient away too. The quick bar SHALL NOT offer the kinds of fill.

#### Scenario: Another first colour
- **WHEN** a shape with a gradient is selected and the user picks light green as the fill in the quick bar
- **THEN** the gradient goes from light green to its second colour

#### Scenario: No fill takes the gradient along
- **WHEN** the user then picks No fill
- **THEN** the shape has neither a fill nor a gradient
