## MODIFIED Requirements

### Requirement: The selection at an angle
A single object at an angle that is no multiple of 90° SHALL show a frame that lies at the same angle, with a handle at each corner and
the rotate handle (see "Rotate by the handle" in `move-and-resize`). A click SHALL select an object at an angle only on the object itself, not on the empty
corners of the upright box around it. A shape without fill and outline SHALL be hit at the turned box of its words. The box and the lasso SHALL select it by that upright box.

#### Scenario: A corner beside a rotated image
- **WHEN** an image lies at 45° and the user clicks inside the upright box around it but beside the image
- **THEN** nothing is selected, and a click on the image selects it

#### Scenario: Lasso around a rotated image
- **WHEN** the user draws a lasso around the upright box of an image at 45°
- **THEN** the image is selected

#### Scenario: Erase a rotated image
- **WHEN** the user clicks with the eraser beside an image at 45°, inside the upright box around it, and then on the image
- **THEN** only the second click removes it

#### Scenario: Click the words of a turned shape without an outline
- **WHEN** a shape with None as its outline, no fill and a short text lies at 90°, and the user clicks where its words are on the board
- **THEN** it is selected, and a click where they would be if it were upright selects nothing
