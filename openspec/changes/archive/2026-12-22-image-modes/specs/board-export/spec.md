## MODIFIED Requirements

### Requirement: Images in an SVG
In an SVG, an image SHALL be its picture, held inside the SVG file, placed as the image's mode
places it and cut off at the image's box, so that the file shows it as the board does, without
malzeit and without network access.

#### Scenario: An image in an SVG
- **WHEN** the user exports a board with a pasted screenshot as SVG and opens the file without network access
- **THEN** the SVG shows the screenshot in the image's place

#### Scenario: A cropped image in an SVG
- **WHEN** the user exports a board with an image whose picture was moved left while cropping as SVG
- **THEN** the SVG shows the part of the picture that the board shows, and nothing outside the image's box
