## ADDED Requirements

### Requirement: Weight and letter spacing in formatted text
In a formatted text with a weight, bold words, headings and the header of a table SHALL stay bold, and all the rest SHALL
have the weight. Its letter spacing SHALL hold for all of it but code, inline and in blocks.

#### Scenario: Bold in a semibold text
- **WHEN** a semibold text with a letter spacing of 10% reads "plain **bold** `code`" under a heading
- **THEN** "plain" is semibold, "bold" and the heading are bold, all three are spaced, and "code" has no letter spacing
