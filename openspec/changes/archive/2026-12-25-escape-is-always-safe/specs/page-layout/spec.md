# Spec Delta

## MODIFIED Requirements

### Requirement: Leave Zen Mode
Escape (in the order of `giving-up`), `Z` and a small button SHALL leave Zen Mode. The button SHALL be where the one that switches Zen Mode on is, SHALL be faint
until the pointer or the keyboard focus is on it, and SHALL then say what it does and with which key. A screen reader SHALL find it as "Leave Zen Mode". After
leaving, the view SHALL stay and the controls SHALL be back as they were, with the tool, the pinned quick bars and
popovers and the inspector, open or collapsed.

#### Scenario: Leave with a key
- **WHEN** the user pans in Zen Mode and presses Escape, or Z
- **THEN** the controls are back with the same tool, and the view is where the user panned to

#### Scenario: Leave with the button
- **WHEN** the user moves the pointer onto the small button at the bottom left
- **THEN** it says "Leave Zen Mode" with its key, and a click brings the controls back

#### Scenario: Pinned panels come back
- **WHEN** a quick bar is pinned and the user switches Zen Mode on and off
- **THEN** the pinned bar does not show in Zen Mode, and afterwards is where it was
