## MODIFIED Requirements

### Requirement: Select with a box
With the Select tool, a drag that starts where there is no object SHALL show a box from the
start point to the pointer, and on release select every object that lies entirely inside it, but
for what frames hide (see "Behind a frame" in `frames`).

#### Scenario: Box around two shapes
- **WHEN** the user drags a box around two rectangles and through the middle of a third
- **THEN** the two rectangles are selected and the third is not

### Requirement: Select with a lasso
With the Lasso tool, a drag SHALL draw a loop along the pointer's path, and on release select
every object that lies entirely inside the loop closed from its end back to its start, but for what
frames hide (see "Behind a frame" in `frames`). With the
Select tool, holding Alt SHALL make a drag on an empty spot a lasso, for as long as Alt is held
when the drag starts.

#### Scenario: Lasso around a stroke
- **WHEN** the Lasso tool is active and the user draws a loop that encloses one stroke and crosses another
- **THEN** the enclosed stroke is selected and the crossed one is not

#### Scenario: Alt with Select
- **WHEN** the Select tool is active and the user holds Alt and drags a loop around a note
- **THEN** a lasso is drawn instead of a box, and the note is selected
