## MODIFIED Requirements

### Requirement: Recently used colours
The panel SHALL show the last twelve colours of the picker that the palette does not have, the last one first.
They SHALL be each person's own, kept in the browser and not in the document. A click SHALL pick one with the
opacity it had. A colour the palette has SHALL NOT show there, whatever its opacity: the palette holds colours without
one, so a see-through colour is picked as the palette's, and its opacity set in the picker.

#### Scenario: Use a colour again
- **WHEN** the user gave a rectangle `#7048e8` in the picker, reloads the page and opens More fills for an ellipse
- **THEN** `#7048e8` is under Recently used, and one click fills the ellipse with it

#### Scenario: A see-through colour of the palette
- **WHEN** `#7048e8` at 50 percent is under Recently used, the user adds `#7048e8` to the palette, and later takes it out again
- **THEN** it is not under Recently used while the palette has `#7048e8`, also after the panel was closed, and is there again afterwards
