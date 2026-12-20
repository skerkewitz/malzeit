## ADDED Requirements

### Requirement: Several lines in a shape
While a shape is open for writing, Enter SHALL start a new line in its text.

#### Scenario: Two lines in a shape
- **WHEN** the user writes "API" in a rectangle, presses Enter and types "r"
- **THEN** the rectangle's text is "API" and "r" on two lines

## REMOVED Requirements

### Requirement: Keys go to the shape's text while writing
**Reason**: The keys rule is one requirement for every text field now.
**Migration**: "Keys go into a focused text field" in `page-layout` covers a shape open for writing and holds the scenario "Letters and Delete"; that Enter starts a new line is "Several lines in a shape" in `shape-text`.
