# Delta: copy-style

## ADDED Requirements

### Requirement: Smooth corners are no style
Copy style and Paste style SHALL leave alone which corners of a polygon are smooth, as they do its corners.

#### Scenario: Paste a style on a curved polygon
- **WHEN** the user copies the style of a red polygon with smooth corners and pastes it onto a black one with sharp corners
- **THEN** that one is red and its corners are sharp
