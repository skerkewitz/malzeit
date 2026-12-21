# Spec Delta

## MODIFIED Requirements

### Requirement: The room link in the inspector
In a room, with nothing selected, the inspector SHALL show the room's link as the link dialog
shows it (see "The link to send" in `rooms`), and under it the room's short link when there is one
(see "The short link to send" in `rooms`), each link with a button that puts it on the
clipboard, and the New room and Leave buttons (see `rooms`).

#### Scenario: Copy the room link
- **WHEN** the user is in a room and selects nothing
- **THEN** the inspector shows the room's link, and its Copy button puts the link on the clipboard

#### Scenario: The short link in the inspector
- **WHEN** the user is in a room that has a short link and selects nothing
- **THEN** the inspector shows the short link under the room's link, with a Copy button of its own

#### Scenario: Room buttons
- **WHEN** the user is in a room and selects nothing
- **THEN** the inspector shows New room and Leave
