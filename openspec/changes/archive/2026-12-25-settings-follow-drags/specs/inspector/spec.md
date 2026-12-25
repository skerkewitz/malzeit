## ADDED Requirements

### Requirement: Settings follow a drag
A setting in the inspector SHALL show its present value while a drag on the board changes it, whether the user or somebody else in the
room drags. A field for a number in which somebody is typing SHALL keep what was typed until it is taken or dropped.

#### Scenario: The angles follow the end of an arc
- **WHEN** the user drags the end of a selected arc from 90° to 120° and has not released it yet
- **THEN** the field for the end shows 120, and after Escape 90 again

#### Scenario: A gradient follows its handles
- **WHEN** the user drags an end of a linear gradient, or the centre or the end of a radial one, and has not released it yet
- **THEN** the fields show its present angle, or its present centre and reach

#### Scenario: The text width follows a dragged side
- **WHEN** the user drags the right side of a text 300 wide 60 to the right and has not released it yet
- **THEN** the text width shows 360

#### Scenario: The settings follow a scaling
- **WHEN** the user drags a corner of a shape with Alt to twice its size and has not released it yet
- **THEN** its line width, corner radius and text size show twice what they were

#### Scenario: Somebody else turns an arc
- **WHEN** Anna has an arc selected and Stefan drags its end to 130° and has not released it yet
- **THEN** the field for the end on Anna's page shows 130

#### Scenario: A typed number stays during a drag
- **WHEN** Anna types 7 as the end of an arc while Stefan drags that end, and presses Escape after he has let go
- **THEN** the field shows 7 until then, and afterwards the end that Stefan gave it
