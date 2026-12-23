# shapes-to-mermaid Delta

## ADDED Requirements

### Requirement: Colours in the source
A black box with black text and no fill or a white one SHALL have no style in the source, so that it takes the look
of the diagram. A box with another line or fill SHALL have both there, white for no fill. A text and an arrow SHALL
have their colour there when it is not black, and a note SHALL have its colour as fill and outline.

#### Scenario: A box with a coloured outline alone
- **WHEN** a red box without a fill is converted
- **THEN** the diagram shows it with a red outline and white inside, not with the fill of the look

## MODIFIED Requirements

### Requirement: The source
The same objects SHALL give the same source: boxes in reading order, then arrows, then colours. The direction
SHALL be left to right when most arrows go across, else top down. An id SHALL be made from the first words of the
box's text, be unique and never a word of Mermaid's. Colours SHALL go along as "Colours in the source" says.

#### Scenario: Readable ids
- **WHEN** three boxes "Check order", "End" and "End" are converted
- **THEN** their ids in the source are `checkOrder`, `endBox` and `endBox2`

#### Scenario: Colours go along
- **WHEN** a black box without a fill, a box with a light red fill and a red arrow between them are converted
- **THEN** the diagram shows a light red box with a black outline and a red arrow, and the source has no style for the black box

#### Scenario: Text in a colour of its own
- **WHEN** a red box with a dark fill and white text is converted
- **THEN** the diagram shows a red line and white text
