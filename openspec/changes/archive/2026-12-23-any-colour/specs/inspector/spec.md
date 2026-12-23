## MODIFIED Requirements

### Requirement: Mind map colours in the inspector
For one selected mind map the inspector SHALL show, above its source, what its colours tell apart: Off,
By depth or By branch, also while the mind map editor is open. It SHALL list the colours in use: the
root's, then one for each level, or for each main branch with its name, at most eleven. A click on one
SHALL open the palette and the picker of `drawing-style`, without an opacity, and the board SHALL follow
the picker. On a dark colour the text SHALL be white.

#### Scenario: Colours of a mind map by depth
- **WHEN** the user selects a mind map with three levels below the root, coloured by depth
- **THEN** the inspector lists the colours of Root, Level 1, Level 2 and Level 3

#### Scenario: Change the colour of a level
- **WHEN** the user picks a dark violet for Level 2
- **THEN** all nodes of the second level are dark violet with white text

#### Scenario: Colours by branch
- **WHEN** a mind map has the main branches "Food" and "Travel" and the user chooses By branch
- **THEN** each main branch has one colour with everything below it, and the inspector lists Root, Food and Travel
