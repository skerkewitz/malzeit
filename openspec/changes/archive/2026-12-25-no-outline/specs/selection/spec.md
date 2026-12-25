## ADDED Requirements

### Requirement: Click on a shape without an outline
A shape without an outline SHALL be under the pointer inside its form when it has a fill, and else at the box around its
text. A double-click inside it SHALL open it for writing with or without a fill.

#### Scenario: A shape without fill and outline
- **WHEN** the user clicks inside a large rectangle without fill and outline, first at its edge and then on its text
- **THEN** nothing is selected at first, and then the rectangle

#### Scenario: A filled shape without an outline
- **WHEN** the user clicks inside a filled rectangle without an outline, away from its text
- **THEN** the rectangle is selected

#### Scenario: Write in a shape without fill and outline
- **WHEN** the user double-clicks inside a rectangle without fill and outline, away from its text
- **THEN** the rectangle opens for writing
