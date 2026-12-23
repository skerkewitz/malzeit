## MODIFIED Requirements

### Requirement: Text sits in the middle of the shape
A shape's text SHALL be centred vertically in the area inside the shape's outline, with a small
margin, and horizontally unless it is aligned left (see "Text alignment"). It SHALL wrap at spaces
to that area's width; a word longer than a line SHALL be broken. The text SHALL be drawn over
the shape's fill, in the colour of its outline unless it has one of its own (see "Text colour").

#### Scenario: Centred
- **WHEN** a rectangle 200 wide and 100 high holds "API"
- **THEN** the word is drawn in the middle of the rectangle, in the rectangle's colour

#### Scenario: Inside a diamond
- **WHEN** a diamond holds a sentence of ten words
- **THEN** the sentence wraps to the diamond's inner area and does not cross its outline

## ADDED Requirements

### Requirement: Text colour
The text of a shape SHALL be able to have any colour of its own, with an opacity of its own, and keep it when the
outline's colour changes. Without one, the default, it SHALL have the outline's colour, whatever the fill. Changing
it SHALL change all selected shapes in one step of the undo history, and no shape drawn later.

#### Scenario: White text on a dark fill
- **WHEN** a black rectangle filled blue holds "API" and the user picks White as its text colour
- **THEN** "API" is white and the outline still black, also in an export as SVG, and Ctrl+Z makes the text black again

#### Scenario: Another outline
- **WHEN** a rectangle has black as its text colour, another has none, both hold text, and the user makes both red
- **THEN** both outlines are red, the first text is black and the second red

#### Scenario: Back to the outline
- **WHEN** a red rectangle has white text and the user picks As the outline
- **THEN** its text is red

#### Scenario: Write in the text colour
- **WHEN** a rectangle filled black with white text is opened for writing
- **THEN** the text being written is white
