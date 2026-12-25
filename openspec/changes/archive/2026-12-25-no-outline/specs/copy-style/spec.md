## ADDED Requirements

### Requirement: No outline in a style
A copied style SHALL hold None as an outline style. A connector SHALL keep its own line style when it is pasted, and so
SHALL a shape that would have neither fill nor text afterwards. The list of attributes SHALL leave it out where all keep
their own.

#### Scenario: None goes along with the fill
- **WHEN** the user copies the style of a filled rectangle without an outline and pastes it onto an empty rectangle
- **THEN** the second rectangle has the fill and no outline

#### Scenario: None pasted onto an arrow
- **WHEN** the user copies the style of a filled red rectangle without an outline and pastes it onto a dashed black arrow
- **THEN** the arrow is red and still dashed
