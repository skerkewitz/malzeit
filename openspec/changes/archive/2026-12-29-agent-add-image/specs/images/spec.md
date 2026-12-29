# images Specification

## ADDED Requirements

### Requirement: Pictures that a camera turned
Where an image's picture is a JPEG that says that the camera was held on its side or upside down, the picture SHALL be shown upright, and its proportions SHALL be those
it then has: on the board, in every mode, while cropping and in exports.

#### Scenario: A photo taken upright
- **WHEN** a room has an image of a photo whose pixels lie on their side, 60 wide and 40 high, with the note that the camera was held upright
- **THEN** the image shows the photo upright, 40 wide and 60 high, and does so after a switch to Crop and in an SVG
