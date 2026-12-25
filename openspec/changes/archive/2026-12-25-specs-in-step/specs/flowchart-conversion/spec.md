# Spec Delta

## MODIFIED Requirements

### Requirement: Colours of the source
Colours and line widths from `style`, `classDef` and `linkStyle` SHALL be taken over exactly, widths at the scale the diagram is shown at. Dashes
set there SHALL become solid, dashed or dotted, whichever is nearest, without a message. A box's
line and text SHALL each keep their own colour; a text without one SHALL be dark, or white on a dark fill. An arrow
SHALL have the colour of its line for both. What the source gives no colour SHALL have that of the diagram's look.

#### Scenario: Colours from classes and styles
- **WHEN** the user converts a flowchart with a class that fills with #ffd8a8, a `style` with the fill lightblue, and a `linkStyle` with a red line 4px wide
- **THEN** the shapes are filled with #ffd8a8 and #add8e6, and the connector is #ff0000 and twice as wide as the outlines

#### Scenario: A box with two colours
- **WHEN** the user converts a flowchart with a `style` with the fill navy, the stroke gold and the colour white
- **THEN** the shape has a gold outline and white text, and no message appears

#### Scenario: Colours of the look
- **WHEN** the user converts a flowchart in the look Board with two boxes, one with the line `style B fill:#ffd8a8`
- **THEN** both shapes have the look's blue outline, the first its light blue fill and the second the fill #ffd8a8

#### Scenario: Dashes from styles
- **WHEN** the user converts a flowchart with a `style` with the dashes 8 4 and a `linkStyle` with the dashes 2 2
- **THEN** the shape's outline is dashed and the connector dotted, and no message appears
