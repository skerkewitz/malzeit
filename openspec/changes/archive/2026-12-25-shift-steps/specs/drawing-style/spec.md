## ADDED Requirements

### Requirement: Fine widths with Ctrl
With Ctrl held, a click, a drag, the wheel and the arrow keys on the width control's track SHALL go in steps of 0.1 (see "Shift and Ctrl
change a step" in `keyboard-shortcuts`). Ctrl with the wheel over the control SHALL zoom neither the page nor the board. The track's
tooltip SHALL say what Shift and Ctrl do.

#### Scenario: Drag with Ctrl
- **WHEN** a rectangle is selected and the user drags the knob with Ctrl held to between the stops 3 and 4
- **THEN** the rectangle's width lies between 3 and 4, in tenths

#### Scenario: The wheel with Ctrl
- **WHEN** a rectangle 3 wide is selected and the user turns the wheel down once with Ctrl over the track, and once over the field beside it
- **THEN** the rectangle is 2.9 wide, and neither the page nor the board zoomed

#### Scenario: The hint names the keys
- **WHEN** the user rests the pointer on the track
- **THEN** its tooltip says that Shift goes two stops at a time and Ctrl in steps of 0.1

## MODIFIED Requirements

### Requirement: The width control
The width SHALL be a track with the ten stops, thin on the left and thick on the right, with a knob on the
width, and a field with the exact width, kept between 0.5 and 50. A click or a drag SHALL pick the nearest stop. Over the
track the wheel SHALL go one stop and not move the board; so SHALL the arrow keys while it has the focus. With Shift these
SHALL go two stops, and a drag SHALL pick only every second one or the last. A width between two stops SHALL put the knob
between them.

#### Scenario: Click a stop
- **WHEN** a rectangle 3 wide is selected and the user clicks the last stop of the track
- **THEN** the rectangle is 24 wide

#### Scenario: Drag with Shift
- **WHEN** a rectangle is selected and the user drags the knob to the stop 6, presses Shift, and drags on to the last stop and back to the stop 2
- **THEN** the width is 6, then 8, then 24 and at last 2

#### Scenario: The wheel
- **WHEN** a rectangle 3 wide is selected and the user turns the wheel up twice over the track
- **THEN** the rectangle is 6 wide and the board did not zoom

#### Scenario: The wheel with Shift
- **WHEN** a rectangle 3 wide is selected and the user turns the wheel up once with Shift over the track
- **THEN** the rectangle is 6 wide

#### Scenario: Keys
- **WHEN** the track has the focus with 3, and the user presses the right arrow and then Ctrl and the left arrow
- **THEN** the width is 3.9

#### Scenario: Type a width
- **WHEN** a rectangle is selected and the user types 5 into the width's field and presses Enter, then 80
- **THEN** the rectangle is 5 wide with the knob between 4 and 6, then 50 wide

### Requirement: The colour picker
Custom… SHALL open the picker in place of the palette, with a way back. It SHALL have a wheel for hue and
saturation, a slider for the brightness, one for the opacity, and fields for hex, RGB, HSL and the opacity in
percent. All SHALL follow each other. Arrow keys SHALL move the wheel and the sliders while they have the focus,
with Shift ten steps (see "Shift and Ctrl change a step" in `keyboard-shortcuts`).

#### Scenario: The fields follow the wheel
- **WHEN** the picker is open and the user clicks the right edge of the wheel's middle
- **THEN** the HSL field shows a hue of 90, and hex and RGB show the same colour

#### Scenario: Values from elsewhere
- **WHEN** the user types `rgb(112, 72, 232)` into Hex, then `#7ae`
- **THEN** the colour is `#7048e8`, then `#77aaee`

#### Scenario: No colour
- **WHEN** the user types `purple` into Hex and leaves the field
- **THEN** the colour stays, and Hex shows it again

#### Scenario: Copy the hex value
- **WHEN** the picker shows `#7048e8` and the user clicks Copy the hex value
- **THEN** the clipboard holds `#7048e8`, also on a page opened at a network address

#### Scenario: The keyboard
- **WHEN** the brightness of the picker has the focus at 91 percent and the user presses Shift and the left arrow
- **THEN** the brightness is 81 percent

