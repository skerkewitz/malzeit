# Spec Delta

## ADDED Requirements

### Requirement: Images in an SVG
In an SVG, an image SHALL be its picture, held inside the SVG file, scaled to the image's box,
so that the file shows it without malzeit and without network access.

#### Scenario: An image in an SVG
- **WHEN** the user exports a board with a pasted screenshot as SVG and opens the file without network access
- **THEN** the SVG shows the screenshot in the image's place
