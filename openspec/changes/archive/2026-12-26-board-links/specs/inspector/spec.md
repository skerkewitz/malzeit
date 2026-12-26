# Spec Delta

## ADDED Requirements

### Requirement: Copy a link to an object
The menu with the ID of one selected object (see "The short ID") SHALL also hold Copy link. It SHALL copy a link to the object as Markdown (see
"Links on the board" in `formatted-text`), also on a page that is no secure context, and say Copied for a moment. The link's text SHALL be
the object's name as in "Where a link on the board leads", cut off when it is long, with its Markdown marks escaped.

#### Scenario: Copy a link to a frame
- **WHEN** a frame named "Retro *2*" is selected, and the user clicks Copy link in the menu beside the heading, opens a note and pastes
- **THEN** the note's field holds "[Retro \*2\*](#…)" with the first eight characters of the frame's ID, and after Escape the note shows the link "Retro *2*"

#### Scenario: A link to an object without text
- **WHEN** an empty rectangle is selected and the user clicks Copy link
- **THEN** the clipboard holds a link with the text "Rectangle"
