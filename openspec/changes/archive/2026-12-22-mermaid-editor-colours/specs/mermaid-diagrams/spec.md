# mermaid-diagrams Specification Delta

## ADDED Requirements

### Requirement: Line numbers in the source editor
The source editor SHALL show the number of each line of the source to its left, counted from 1. A
line too long for the editor SHALL wrap and have its number at its first row. The line with the
cursor SHALL be marked, and so SHALL, in red, the line that Mermaid's error message names. The
source box in the inspector SHALL have neither numbers nor marks.

#### Scenario: Numbers beside the lines
- **WHEN** the source editor is open on a source of three lines and the user adds a fourth
- **THEN** the numbers 1 to 4 stand beside the lines, and line 4 is marked as the one with the cursor

#### Scenario: A long line
- **WHEN** the second of three lines is so long that it wraps
- **THEN** the number 2 stands at its first row and the number 3 at the line after its last row

#### Scenario: Find the line of an error
- **WHEN** Mermaid's message says "Error at line 3"
- **THEN** line 3 is marked in red, and the mark goes away once the source can be drawn

### Requirement: Colours in the source editor
The source editor SHALL show keywords, names, texts, arrows and brackets in a colour each, also in
a diagram inside another one. A source of a type Mermaid does not know SHALL be plain text. The
source box in the inspector SHALL stay plain text.

#### Scenario: A diagram inside another one
- **WHEN** the source is a flowchart that holds a sequence diagram
- **THEN** the keywords, names, texts and arrows of both have the same colours, and the brackets of the flowchart have theirs

#### Scenario: A source of an unknown type
- **WHEN** the user replaces the source with "hello" and "world" on two lines
- **THEN** both lines are plain text with the numbers 1 and 2

#### Scenario: Change the type
- **WHEN** the source editor is open on a flowchart and the user replaces its source with a pie chart
- **THEN** the pie chart's keywords and numbers are coloured
