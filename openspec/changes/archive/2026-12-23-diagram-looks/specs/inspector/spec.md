# inspector Delta

## ADDED Requirements

### Requirement: The look in the inspector
When the selection holds at least one diagram, the inspector SHALL show the looks Board, Mermaid and Plain (see
`mermaid-diagrams`), with the one that all selected diagrams share pressed. A click SHALL give it to all of them.

#### Scenario: Diagrams of two looks
- **WHEN** the user selects a diagram in Board, one in Plain and a rectangle
- **THEN** the inspector shows the looks with none pressed, and no source

### Requirement: Mind map colours in each look
The colours the inspector lists for a mind map SHALL be those it is drawn with; in the look Mermaid these are the
outlines, and the inside stays light. Off SHALL be offered only in Plain, since the other looks have no grey map:
there a map whose source does not ask for colours SHALL show By branch.

#### Scenario: Colours in the look Mermaid
- **WHEN** the user gives a mind map coloured by depth the look Mermaid and picks `#7048e8` for Level 1
- **THEN** the first level has an outline in that colour, a light inside and dark text

#### Scenario: No Off outside Plain
- **WHEN** a mind map in Board whose source does not ask for colours is selected
- **THEN** By branch is pressed and there is no Off, and after choosing Plain there is, pressed

## MODIFIED Requirements

### Requirement: Mind map colours in the inspector
For one selected mind map the inspector SHALL show, above its source, what its colours tell apart: Off,
By depth or By branch, also while the mind map editor is open. It SHALL list the colours in use: the
root's, then one for each level, or for each main branch with its name, at most eleven. A click on one
SHALL open the palette and the picker of `drawing-style`, without an opacity, and the board SHALL follow
the picker. On a dark colour the text SHALL be white, but not in the look Mermaid.

#### Scenario: Colours of a mind map by depth
- **WHEN** the user selects a mind map with three levels below the root, coloured by depth
- **THEN** the inspector lists the colours of Root, Level 1, Level 2 and Level 3

#### Scenario: Change the colour of a level
- **WHEN** the user picks a dark violet for Level 2
- **THEN** all nodes of the second level are dark violet with white text

#### Scenario: Colours by branch
- **WHEN** a mind map has the main branches "Food" and "Travel" and the user chooses By branch
- **THEN** each main branch has one colour with everything below it, and the inspector lists Root, Food and Travel

### Requirement: Mind map colours are kept in the source
The choice of what a mind map's colours tell apart and every colour the user changed SHALL be written into the settings of the diagram's
source, and nothing else there SHALL change. While the source sets colours itself, a Reset colours
button SHALL take them out. Off SHALL take the choice and the colours out; choosing By depth or By
branch again during the same visit SHALL bring the user's colours back.

#### Scenario: A colour in the source
- **WHEN** the user picks `#7048e8` for Level 2 of a mind map whose settings hold a title
- **THEN** the source's settings name that colour for the second level, and the title is unchanged

#### Scenario: Colours off and on again
- **WHEN** the user changed the colour of Level 1 of a mind map in Plain, chooses Off and then By depth
- **THEN** the map is grey after Off, and has the user's colour for Level 1 again after By depth

#### Scenario: Reset the colours
- **WHEN** a mind map sets a colour of its own and the user clicks Reset colours
- **THEN** the map has the colours of its look, and the source's other settings are unchanged
