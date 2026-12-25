## ADDED Requirements

### Requirement: The selection at an angle
A single object at an angle that is no multiple of 90° SHALL show a frame that lies at the same angle, with a handle at each corner and
the rotate handle (see "Rotate by the handle" in `move-and-resize`). A click SHALL select an object at an angle only on the object itself, not on the empty
corners of the upright box around it. The box and the lasso SHALL select it by that upright box.

#### Scenario: A corner beside a rotated image
- **WHEN** an image lies at 45° and the user clicks inside the upright box around it but beside the image
- **THEN** nothing is selected, and a click on the image selects it

#### Scenario: Lasso around a rotated image
- **WHEN** the user draws a lasso around the upright box of an image at 45°
- **THEN** the image is selected

#### Scenario: Erase a rotated image
- **WHEN** the user clicks with the eraser beside an image at 45°, inside the upright box around it, and then on the image
- **THEN** only the second click removes it
