## ADDED Requirements

### Requirement: Know what a person has selected
On request, the tool SHALL give the agent the objects that one person in the room has selected, found by the person's screen
name. It SHALL give each object as it does when the agent reads the board, and SHALL say so when nothing is selected. It SHALL
ask that person's page at that moment. A name in other upper and lower case SHALL do when nobody has the exact one.

#### Scenario: This note
- **WHEN** Stefan has selected one of two notes and the agent asks what Stefan has selected
- **THEN** it gets that note with its id, place, size, colour and text, and not the other

#### Scenario: Nothing selected
- **WHEN** Stefan has nothing selected and the agent asks what Stefan has selected
- **THEN** the tool says that nothing is selected, and that is no error

#### Scenario: Deleted a moment ago
- **WHEN** Stefan's page names an object that is no longer on the board
- **THEN** the tool gives the other selected objects and says which id is not on the board

### Requirement: When the selection is not known
When the tool cannot know a person's selection, it SHALL say why, end with an error and guess nothing: nobody in the room has the name, and
it lists the names there are; several people have it; that person's page cannot tell it or did not answer in time; too many questions
were asked; or the connection was lost. Unless exactly one person has the name, no page SHALL be asked. The other commands SHALL work while
the question is open.

#### Scenario: Two people of one name
- **WHEN** two people called Stefan are in the room and the agent asks what Stefan has selected
- **THEN** the tool says that there are two, and neither page is asked

#### Scenario: Nobody of that name
- **WHEN** Stefan and Anna are in the room and the agent asks what Tom has selected
- **THEN** the tool says that there is no Tom, and names Stefan and Anna

#### Scenario: The page does not answer
- **WHEN** Stefan's page does not answer in time
- **THEN** the tool says that Stefan's page did not answer, and gives no objects
