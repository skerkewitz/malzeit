## MODIFIED Requirements

### Requirement: The selection shows
Each selected object SHALL show a thin frame around it, and the selection as a whole a frame
with a handle at each corner. A single selected line or arrow SHALL show a handle at each end
instead of the frame, and a bend handle that looks unlike them (see "Bend a connector" in
`move-and-resize`).

#### Scenario: One rectangle selected
- **WHEN** a rectangle is selected
- **THEN** a frame with four corner handles is shown around it

#### Scenario: One arrow selected
- **WHEN** an arrow is selected on its own
- **THEN** a handle is shown on each of its two ends, and a bend handle halfway between them
