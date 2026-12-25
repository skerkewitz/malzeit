## ADDED Requirements

### Requirement: A rotated image
Fill, Fit and Crop SHALL apply within the image's box before it is turned, and the picture SHALL turn with the box. Cropping
SHALL work on an image at any angle: the whole picture shows at that angle, a drag moves the picture with the
pointer, and a drag on its corner scales it along its own sides.

#### Scenario: Crop a rotated image
- **WHEN** an image in Crop is turned by 90° and the user moves its picture 30 down while cropping
- **THEN** the picture is 30 further down on the board, and the box is where it was

#### Scenario: The mode of a rotated image
- **WHEN** the user turns an image by 90° and chooses Fit
- **THEN** the whole picture shows on its side
