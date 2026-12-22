## ADDED Requirements

### Requirement: Text in round corners
In a rectangle with rounded corners, the area for its text SHALL keep clear of the corners, so
that the text does not cross the outline, also in a pill.

#### Scenario: Text in a pill
- **WHEN** a rectangle 200 wide and 60 high with a radius of 9999 holds a sentence that fills its width
- **THEN** the sentence wraps inside the pill's straight part and does not cross its round ends
