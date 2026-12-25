# object-opacity Specification

## Purpose

Showing an object or a group pale as a whole, such as a part of a user interface that is switched off.

## Requirements

### Requirement: The opacity of an object
Every object but a frame SHALL have an opacity from 0 to 100%, 100% until it is changed. It SHALL fade as one picture:
its fill, outline and text SHALL NOT show through each other. Its colours SHALL keep their own opacity, and the two
SHALL multiply.

#### Scenario: Fade a shape as one picture
- **WHEN** a red rectangle with a thick black outline gets an opacity of 50%
- **THEN** its outline is grey all over, with no red in it, and its fill is light red

#### Scenario: The opacity of a colour stays
- **WHEN** a rectangle without an outline whose black fill has 50% gets an opacity of 50%
- **THEN** a quarter of the black shows, and the fill still has 50%

### Requirement: The opacity of a group
A group SHALL have an opacity of its own, and SHALL fade as one picture with all it holds. The opacity of an object, of its
group and of the groups around that SHALL multiply. When its objects say different things, as after two people changed them at
once, that of the lowest one that has a value SHALL count for all.

#### Scenario: Fade a group as one picture
- **WHEN** a white button lies on a black panel, both are a group, and the group gets an opacity of 40%
- **THEN** the button is white with no black in it, and the panel is grey

#### Scenario: A group in a faded group
- **WHEN** a group with an opacity of 50% is in a group that gets 50%
- **THEN** a quarter of it shows

### Requirement: What lies between a group's objects
A group's opacity SHALL NOT change the drawing order. Where other objects lie between its own, each unbroken run of its
objects SHALL fade as one picture.

#### Scenario: Something between
- **WHEN** a note that is not in a faded group lies between the group's two rectangles
- **THEN** the note shows in full on the lower rectangle, and through the upper one

### Requirement: Marks in a faded group
A mark (see `highlighter`) that no other object of its faded group covers SHALL still mix with everything below it.

#### Scenario: A faded mark over a text
- **WHEN** a mark over a black area is in a group with a rectangle elsewhere, and the group gets an opacity of 50%
- **THEN** the area under the mark is still nearly black

### Requirement: Objects that cannot be seen
An object with an opacity of 0% SHALL be selected, erased and searched as any other, and its selection SHALL show.

#### Scenario: Find an invisible object
- **WHEN** a filled rectangle has an opacity of 0% and the user clicks where it is
- **THEN** it is selected, and its border and handles show

### Requirement: Copies keep the opacity
Copies SHALL have the opacity of what they copy, and copied groups that of the groups they are copies of. A copy of a part of a
group SHALL have only its own.

#### Scenario: Duplicate a faded group
- **WHEN** a group with an opacity of 40% is duplicated and the original gets 100%
- **THEN** the copy still has 40%
