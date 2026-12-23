## ADDED Requirements

### Requirement: Fonts in an SVG
An SVG SHALL carry the font files its text is set in, and no others, so that it looks the same in a browser without
malzeit. Text without a font SHALL name the system's, and an SVG with only such text SHALL carry no font.

#### Scenario: Fonts in an SVG
- **WHEN** the user exports a text in Serif, and then a handwritten one with a Cyrillic word in italics and a Greek letter
- **THEN** the first file carries Serif alone, and the second the handwritten font, upright and italic, and Sans for the Greek letter
