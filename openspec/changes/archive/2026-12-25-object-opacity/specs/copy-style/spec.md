## ADDED Requirements

### Requirement: The opacity in a style
A copied style SHALL hold the opacity as the inspector shows it: of a whole group the group's, else the object's own. Pasting
SHALL set it in the same way, and the list of parts SHALL offer it. An image SHALL have a style only while it is faded. An
opacity that the selected objects have already SHALL NOT count as something that fits.

#### Scenario: The opacity goes along
- **WHEN** the user copies the style of a group of 40% and pastes it onto an image
- **THEN** the image has 40%

#### Scenario: Leave the opacity out
- **WHEN** the user copies the style of a red line of 40%, opens the list for a black line, unticks Opacity and presses Enter
- **THEN** the line is red and still has 100%
