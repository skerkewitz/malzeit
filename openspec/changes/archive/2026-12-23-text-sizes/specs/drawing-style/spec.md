# drawing-style delta

## MODIFIED Requirements

### Requirement: Text size
Text SHALL take the selected colour and a size of its own: 16, 24, 36, 64 or 96 canvas units, or any other from 4
to 400 in steps of 0.1 (see "The text size control"), chosen in the inspector, and in the quick bar when only
texts are selected. 24 SHALL be selected when the page loads. The width SHALL NOT change texts.

#### Scenario: Large text
- **WHEN** the width is 1.5, the user picks 36 for the text tool and writes a text
- **THEN** the text is 36 canvas units high

#### Scenario: A heading
- **WHEN** the user picks 96 for the text tool and writes two texts
- **THEN** both are 96 canvas units high

#### Scenario: Text size in the quick bar
- **WHEN** one text of size 24 is selected and the user picks 16 in the quick bar's Text size, then types 50 there
- **THEN** the text is size 16, then 50, and the control stays open until Escape

## ADDED Requirements

### Requirement: The text size control
The text size SHALL be five buttons, 16, 24, 36, 64 and 96, and a field with the exact size. A typed size SHALL be
kept between 4 and 400, also when a press elsewhere ends the typing, and go to the texts it was typed for. A size
picked or typed SHALL be one change in the history.

#### Scenario: Type a text size
- **WHEN** a text is selected and the user types 48 into the field and presses Enter, then 1000
- **THEN** the text is size 48 with no button selected, then size 400

### Requirement: The text size in use
The field, and the button in the quick bar, SHALL show the size the selected texts share, rounded to a tenth, and
that size's button SHALL look selected if it has one. A size from the handles or a file SHALL show even outside the
limits and stay until another is picked. For different sizes the field SHALL be empty and no button look selected;
a size picked SHALL go to all.

#### Scenario: A size from the handles
- **WHEN** the user makes a text of size 24 larger by its handles
- **THEN** the field shows its new size and no button looks selected

#### Scenario: Texts of different sizes
- **WHEN** a text of size 24, a rectangle with text and an arrow, whose text has size 16, are selected
- **THEN** the field is empty and no button looks selected, and typing 40 gives all three the size 40
