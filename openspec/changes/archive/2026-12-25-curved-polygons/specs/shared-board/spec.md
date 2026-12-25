# Delta: shared-board

## ADDED Requirements

### Requirement: Smooth corners in a room
Which corners of a polygon are smooth SHALL count as part of its corners, so that when two people change them at the same time, one of the
two changes lands whole.

#### Scenario: Two change the corners of a polygon
- **WHEN** Anna makes a corner of a polygon smooth and Ben then adds a corner before it
- **THEN** both see the same polygon, with the corner smooth that Anna chose
