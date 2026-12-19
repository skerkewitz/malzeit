# Spec Delta

## MODIFIED Requirements

### Requirement: Ends stick where they are drawn
When a line or arrow is drawn, an end that is placed on a rectangle, ellipse, note, text,
Mermaid diagram or image SHALL stick to it. On means inside it or within 6 screen pixels of its
outline. Where such objects overlap, the end SHALL stick to the one drawn last. The end SHALL
stay where the user put it, not jump to another point of the object.

#### Scenario: Arrow between two notes
- **WHEN** the user draws an arrow from inside one note to inside another
- **THEN** the arrow's start sticks to the first note and its end to the second

#### Scenario: End on empty space
- **WHEN** the user draws an arrow from a rectangle to an empty spot
- **THEN** only the arrow's start sticks

#### Scenario: Arrow to a diagram
- **WHEN** the user draws an arrow from a note to inside a Mermaid diagram
- **THEN** the arrow's end sticks to the diagram

#### Scenario: Arrow to a part of a screenshot
- **WHEN** the user draws an arrow from a note to a button in a pasted screenshot and then makes the image twice as large
- **THEN** the arrow's end sticks to the image and still points at the button
