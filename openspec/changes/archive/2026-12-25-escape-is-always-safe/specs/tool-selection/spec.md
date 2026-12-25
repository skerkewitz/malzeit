# Spec Delta

## ADDED Requirements

### Requirement: Escape picks Select
When a tool other than Select is active and nothing before it in "The order in which things end" (`giving-up`) is left, Escape SHALL make
Select the active tool, whether the tool selection lock is on or off. The lock SHALL stay as it is.

#### Scenario: Put the tool down
- **WHEN** the shape tool is active, with the tool selection lock on or off, and the user presses Escape
- **THEN** Select is active, and the lock is as it was

## MODIFIED Requirements

### Requirement: Tool selection lock
The toolbar SHALL begin with a switch, Tool selection lock, that shows an open or a closed lock. A click
on it or `Q`, under the same conditions as the keys of the tools, SHALL switch it, without changing the
active tool. While it is on, every tool SHALL stay active after use, with its chosen shape and without
selecting what it made, until the user picks another or presses Escape. It SHALL be off at first, and the browser SHALL keep
the choice for the next visit.

#### Scenario: Several rectangles in a row
- **WHEN** the tool selection lock is on, the shape tool with the rectangle is active and the user draws a rectangle
- **THEN** the shape tool is still active, and the next drag draws another rectangle

#### Scenario: The tool selection lock keeps the tool
- **WHEN** the frame tool is active, the user clicks the tool selection lock and draws a frame
- **THEN** the switch shows a closed lock, and the frame tool is still active with nothing selected

#### Scenario: The tool selection lock after a reload
- **WHEN** the user presses Q and reloads the page
- **THEN** the tool selection lock is still on
