## ADDED Requirements

### Requirement: Palette changes in the history
Adding a colour to the palette, giving one another name, taking one out and bringing back malzeit's colours SHALL
each be one change that can be undone. In a room, undo SHALL take back only the user's own changes of the palette
and leave what others changed since.

#### Scenario: Undo a colour taken out
- **WHEN** the user takes Red out of the palette, closes the panel and presses Ctrl+Z
- **THEN** the palette has Red again, and Ctrl+Y takes it out

#### Scenario: Undo beside a colleague's colour
- **WHEN** Anna adds Brand to the palette, Stefan adds Teal after it, and Anna presses Ctrl+Z
- **THEN** both palettes have Teal and no Brand
