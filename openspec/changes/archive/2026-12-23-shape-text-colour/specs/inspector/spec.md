## ADDED Requirements

### Requirement: Text colour in the inspector
With a shape selected that has text, the inspector SHALL show the text colour above the text size: As the outline,
then white and five line colours side by side, and a button for all others. What the texts share SHALL be pressed,
nothing when they differ.

#### Scenario: Texts that differ
- **WHEN** a rectangle with white text and one whose text is as the outline are selected
- **THEN** no text colour is pressed, and picking As the outline makes both texts follow their outlines
