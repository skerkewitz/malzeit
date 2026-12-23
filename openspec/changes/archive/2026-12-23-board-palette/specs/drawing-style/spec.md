## MODIFIED Requirements

### Requirement: The palette
Where one colour is chosen from a few side by side, a button after them SHALL open all others; the colour buttons
of the quick bar SHALL open the same. It SHALL be a small panel with rows of six: strong colours, light ones, those of
notes and those added to the board, then the colours used last, Custom… and Edit palette…, and for a fill No fill. A
click on a colour SHALL pick it and close the panel. The colour in use SHALL look selected.

#### Scenario: One click picks
- **WHEN** a rectangle is selected and the user opens More colours in the inspector and clicks Note purple
- **THEN** the panel closes and the rectangle is `#d0bfff`

#### Scenario: A colour that is not in the palette
- **WHEN** a line in `#7048e8` is selected and the user opens Line colour in its quick bar
- **THEN** no colour of the palette looks selected, and the panel shows `#7048e8` as the current colour, which opens the picker with its values

## ADDED Requirements

### Requirement: The palette of the board
Each board SHALL have one palette, the same for everybody, and a new board SHALL have malzeit's eighteen colours.
It SHALL be kept with the board in the browser. In a room a change SHALL show for everyone, and when two people
change different colours at once, both changes SHALL hold. No change of the palette SHALL change an object: each
keeps the colour it has.

#### Scenario: Everybody's palette
- **WHEN** Anna and Stefan are in a room, Anna adds `#7048e8` as "Brand", and Stefan opens More colours
- **THEN** Stefan's palette has Brand, and one click gives his rectangle `#7048e8`

#### Scenario: Two people add a colour
- **WHEN** Anna adds `#7048e8` and Stefan `#0ca678` at the same moment
- **THEN** both palettes have both colours, in the same order

#### Scenario: A new board starts anew
- **WHEN** the palette has Brand and the user starts a new board
- **THEN** the palette has malzeit's eighteen colours and no others

### Requirement: Add a colour to the palette
"+" in the picker SHALL put its colour into the board's palette, without its opacity, after those added before,
under the name typed beside it or, without one, its hex value. The picker SHALL stay open. For a colour that is in
the palette it SHALL say so, with its name. A board SHALL take 48 colours besides malzeit's.

#### Scenario: A colour with a name
- **WHEN** the user types `#7048e8` into Hex and "Brand" as its name in the palette, and presses Enter
- **THEN** the picker says that the palette has Brand, and the palette shows it in a row of its own

#### Scenario: A colour without a name
- **WHEN** the user picks `#7048e8` at 50 percent in the picker and clicks "+"
- **THEN** the palette has `#7048e8` under its hex value, and it is no longer under Recently used

### Requirement: Edit the palette
Edit palette… SHALL list the board's colours in place of the palette, each with its name in a field and a button
that takes it out. A name SHALL be taken when its field is left, by Enter, or when the panel closes; an empty one
SHALL give back malzeit's name or the hex value. When one of malzeit's colours is taken out or has another name, a
button SHALL bring them all back as they were and leave the added ones.

#### Scenario: Another name
- **WHEN** the user gives Red the name "Late" in Edit palette… and clicks elsewhere on the page
- **THEN** the palette and the tooltips call the colour Late

#### Scenario: Taken out
- **WHEN** a red rectangle is on the board and the user takes Red out of the palette
- **THEN** the palette has no Red, and the rectangle is red as before

#### Scenario: malzeit's colours again
- **WHEN** the palette has Brand but not Red, and the user clicks Bring back malzeit's colours
- **THEN** the palette has Red in its old place, and Brand

### Requirement: The few follow the palette
The colours offered side by side for lines, fills, notes and grids SHALL be the ones malzeit offers there that are
in the board's palette, under their names in it. In the places of those taken out SHALL stand the first ones added
to the board.

#### Scenario: A colour of the board in reach
- **WHEN** the user adds `#7048e8` as "Brand" and takes Red out of the palette
- **THEN** the line colours in the inspector are black, blue, green, orange, grey and Brand
