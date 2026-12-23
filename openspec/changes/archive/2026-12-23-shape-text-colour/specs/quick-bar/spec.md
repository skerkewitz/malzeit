## ADDED Requirements

### Requirement: Text colour in the quick bar
When the selection holds only shapes and one of them has text, the quick bar SHALL also hold the text colour after
the line colour: a button with a letter over a bar in that colour. It SHALL open the palette with As the outline
first.

#### Scenario: Text colour from the quick bar
- **WHEN** a rectangle with text is selected and the user opens Text colour in its quick bar and picks White
- **THEN** its text is white, the palette is closed, and the button's tooltip says White

#### Scenario: No text, no text colour
- **WHEN** a rectangle without text is selected
- **THEN** neither the quick bar nor the inspector has a text colour
