# Spec Delta

## ADDED Requirements

### Requirement: Links on the board in an SVG
A link to an object (see "Links on the board" in `formatted-text`) SHALL lead to that object in an SVG that holds it, in the same tab. In an SVG
without the object it SHALL be text without a link. A PNG SHALL show both as the board does.

#### Scenario: A link to an exported frame
- **WHEN** the user exports a board with a note that has a link to a frame as SVG
- **THEN** the link's text is inside a link to the element that holds the frame

#### Scenario: A link to something that is not in the picture
- **WHEN** the user exports only the note as SVG
- **THEN** the file holds the link's text, looking as on the board, and no link
