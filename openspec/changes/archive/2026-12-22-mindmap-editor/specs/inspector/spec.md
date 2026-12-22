# Spec Delta

## ADDED Requirements

### Requirement: Mind map colours in the inspector
When exactly one mind map is selected, the inspector SHALL show, above its source, what its colours
tell apart as a choice of Off, By depth and By branch, also while the mind map editor is open. It
SHALL list the colours in use: the root's, then one for each level the map has, or for each main
branch with its name, at most eleven. Clicking a colour SHALL let the user pick another, and the
board SHALL follow while they pick. On a dark colour the text SHALL be white.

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
- **WHEN** the user changed the colour of Level 1, chooses Off and then By depth
- **THEN** the map is grey after Off, and has the user's colour for Level 1 again after By depth

#### Scenario: Reset the colours
- **WHEN** a mind map sets a colour of its own and the user clicks Reset colours
- **THEN** the map has malzeit's colours, and the source's other settings are unchanged
