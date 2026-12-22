## MODIFIED Requirements

### Requirement: Resize with the corner handles
Dragging a corner handle of the selection SHALL scale the selected objects from the opposite
corner, following the pointer. Shift SHALL keep the selection's proportions. A selection with a
text, a Mermaid diagram or an object that keeps its proportions SHALL always keep them; a text's
size and a diagram's drawing SHALL scale with it. An image's picture sits in its box by its mode
(see `images`). Line widths SHALL stay. The selection SHALL NOT turn over: it stops at a small
minimum size.

#### Scenario: Larger rectangle
- **WHEN** a 100 by 100 rectangle is selected and the user drags its bottom right handle 50 pixels right and 100 pixels down
- **THEN** the rectangle is 150 wide and 200 high, with its top left corner where it was

#### Scenario: Note text refits
- **WHEN** a note is made twice as large
- **THEN** its text is laid out again for the new size and still fits inside it

#### Scenario: Text keeps its proportions
- **WHEN** a text of size 24 is selected and the user drags a corner so that the selection becomes twice as wide
- **THEN** the text is size 48, and the selection is twice as wide and twice as high

#### Scenario: Diagram keeps its proportions
- **WHEN** a Mermaid diagram 300 wide and 100 high is selected and the user drags its bottom right handle until the selection is 600 wide
- **THEN** the diagram is 600 wide and 200 high, and its drawing is twice as large

#### Scenario: Image takes any proportions
- **WHEN** an image 400 wide and 300 high that does not keep its proportions is selected and the user drags its bottom right handle 200 pixels left and 200 pixels up
- **THEN** the image is 200 wide and 100 high

#### Scenario: Image keeps its proportions
- **WHEN** an image 400 wide and 300 high that does not keep its proportions is selected and the user holds Shift and drags its bottom right handle until the selection is 200 wide
- **THEN** the image is 200 wide and 150 high, shows the whole picture, and still does not keep its proportions

## ADDED Requirements

### Requirement: Keep proportions
Shapes, images and notes SHALL have a setting, Keep proportions. While it is on, every resize of
the object SHALL keep the ratio of its width to its height, as if Shift were held, and a
selection that holds such an object SHALL keep the selection's proportions. Switching the setting
on or off SHALL NOT change the size. Shift SHALL NOT switch it on.

#### Scenario: A rectangle keeps its proportions
- **WHEN** a rectangle 200 wide and 100 high that keeps its proportions is selected and the user drags its bottom right handle 100 pixels right, without Shift
- **THEN** the rectangle is 300 wide and 150 high

#### Scenario: A selection with a square
- **WHEN** a square that keeps its proportions and a rectangle 200 wide and 100 high that does not are selected and the user drags the bottom right handle only to the right
- **THEN** the selection keeps its proportions, the square stays a square, and the rectangle is still twice as wide as high

### Requirement: Kept proportions in a room
A resize SHALL send an object's place and size as one change, so that when two people resize the
same object at the same time, every board ends with the size one of them gave it, never with the
width of one and the height of the other.

#### Scenario: Two resize one circle
- **WHEN** two people in a room resize the same circle at the same time, one to 100 by 100 and the other to 300 by 300
- **THEN** both boards show the same circle, 100 by 100 or 300 by 300
