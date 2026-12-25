## ADDED Requirements

### Requirement: Weights and letter spacing in a file
A file SHALL hold the weight and the letter spacing of a text or shape, and neither where it is Regular or 0%. Texts and
shapes of older malzeit SHALL have neither and look as before.

#### Scenario: A spaced title comes back
- **WHEN** a semibold text with a letter spacing of 12% is saved and the file opened again
- **THEN** the text has both, and a regular text beside it has neither in the file
