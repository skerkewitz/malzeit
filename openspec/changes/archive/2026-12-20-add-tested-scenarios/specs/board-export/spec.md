## MODIFIED Requirements

### Requirement: Copy image
Copy image SHALL put the PNG on the system clipboard, as it would be downloaded, and a message
SHALL confirm it. Where the browser gives the page no access to write images to the clipboard,
such as a page opened over plain HTTP at a network address, the dialog SHALL NOT show Copy
image. If the browser refuses the copy, a message SHALL say so.

#### Scenario: Copy
- **WHEN** the user opens the export dialog on a board with a rectangle and clicks Copy image
- **THEN** the clipboard holds a PNG image of the rectangle, and a message says the image was copied

#### Scenario: No clipboard access
- **WHEN** the browser gives the page no access to write images to the clipboard and the user opens the export dialog
- **THEN** the dialog offers Download PNG and Download SVG, and no Copy image

#### Scenario: Copy refused
- **WHEN** the user clicks Copy image and the browser refuses to write the image to the clipboard
- **THEN** a message says that the browser did not allow copying
