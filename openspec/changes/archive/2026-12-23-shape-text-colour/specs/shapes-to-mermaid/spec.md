## MODIFIED Requirements

### Requirement: The source
The same objects SHALL give the same source: boxes in reading order, then arrows, then colours. The direction
SHALL be left to right when most arrows go across, else top down. An id SHALL be made from the first words of the
box's text, be unique and never a word of Mermaid's. Line, text and fill colours SHALL go along only where they
differ from black on white; a note SHALL keep its colour.

#### Scenario: Readable ids
- **WHEN** three boxes "Check order", "End" and "End" are converted
- **THEN** their ids in the source are `checkOrder`, `endBox` and `endBox2`

#### Scenario: Colours go along
- **WHEN** a black box without a fill, a box with a light red fill and a red arrow between them are converted
- **THEN** the diagram shows a light red box and a red arrow, and the source has no style for the black box

#### Scenario: Text in a colour of its own
- **WHEN** a red box with a dark fill and white text is converted
- **THEN** the diagram shows a red line and white text
