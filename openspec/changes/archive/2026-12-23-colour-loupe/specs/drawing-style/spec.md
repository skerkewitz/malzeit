## ADDED Requirements

### Requirement: The loupe
The colour picker SHALL have a loupe that takes a colour from the board as it is seen, pictures and see-through
objects included, but not the selection's frame and handles. Over the board it SHALL show the pixels around the
pointer enlarged and the hex value of the middle one; a click SHALL take that colour into the picker, which keeps its
opacity and stays open. Over a control it SHALL show nothing, and a click SHALL only end it. The wheel SHALL still
move and zoom the board.

#### Scenario: A colour from a picture
- **WHEN** a picture on the board is `#336699` at one place, and the user opens the picker for a rectangle's fill, picks the loupe and clicks that place
- **THEN** the picker shows `#336699`, and the rectangle has that fill once the picker is closed

#### Scenario: The glass shows the value
- **WHEN** the loupe is on and the pointer is over a note in `#ffec99`
- **THEN** the glass beside the pointer shows `#ffec99`

#### Scenario: The opacity stays
- **WHEN** the picker shows a colour with an opacity of 50 percent and the user takes `#ffec99` from a note
- **THEN** the picker shows `#ffec99` with an opacity of 50 percent

#### Scenario: Leave the loupe
- **WHEN** the loupe is on and the user presses Escape
- **THEN** the loupe is gone, and the picker is still open with the colour it had
