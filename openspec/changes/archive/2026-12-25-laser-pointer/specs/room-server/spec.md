## ADDED Requirements

### Requirement: Limits on the trail of the laser pointer
A presence SHALL carry at most 8 pieces of trails of the laser pointer with 500 points together. The server SHALL refuse one with more with
status 413, and one whose pieces are not of the right shape with status 400. It SHALL pass on only what belongs to a trail, SHALL NOT keep
it, and SHALL NOT send it to a person who joins later or comes back.

#### Scenario: Too many points
- **WHEN** a client sends a presence with 501 points of a trail
- **THEN** the server refuses it with status 413, and no one in the room receives it

#### Scenario: A trail is not kept
- **WHEN** Anna sends a piece of a trail and Tom joins the room after that
- **THEN** those who were in the room got it, and Tom gets nothing of it
