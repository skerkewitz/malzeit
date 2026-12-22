## ADDED Requirements

### Requirement: Growing with kept proportions
A shape whose text grows and that keeps its proportions SHALL grow in width as well as in height,
in the same ratio, from its top left corner, until the text fits.

#### Scenario: A growing circle
- **WHEN** the user types a sentence of forty words into a circle 100 by 100 whose text grows
- **THEN** the circle has grown until the sentence fits, and it is still as wide as it is high
