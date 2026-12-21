## ADDED Requirements

### Requirement: Images of older malzeit
An image saved before format version 12 SHALL open in Fill. Its box has its picture's
proportions, so it SHALL look as it did.

#### Scenario: An old image
- **WHEN** the user opens a file of format version 10 with an image
- **THEN** the image is in Fill and shows its whole picture, as before
