## ADDED Requirements

### Requirement: A run of arrow keys is one change
One run of arrow keys (see "A run of arrow keys" in `move-and-resize`) SHALL be one change, with the ends that follow and the frames the objects
went into.

#### Scenario: Undo a run of arrow keys
- **WHEN** the user presses the right arrow key five times and the down arrow key once, and at once Ctrl+Z
- **THEN** the selection is back where it was, and Ctrl+Y moves it there again
