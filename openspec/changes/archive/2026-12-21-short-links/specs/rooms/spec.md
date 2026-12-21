# Spec Delta

## ADDED Requirements

### Requirement: The short link to send
On a server with short links on (see "The options for short links" in `server`), the link dialog
SHALL show the room's short link under the room link, with a button of its own that copies it.
The room link SHALL show without waiting for the short one. When there is no short link, the dialog
SHALL show the room link alone and no error.

#### Scenario: A short link to read out
- **WHEN** the user shares a board on a server with short links on, opened under a name colleagues can reach
- **THEN** the dialog shows the room's link and under it a short link of is.gd, each with a button that copies it, and whoever joins sees the same short link

#### Scenario: No short link to be had
- **WHEN** the user shares a board on a server with short links on, and is.gd refuses
- **THEN** the dialog shows the room's link alone, and no message appears

### Requirement: When no short link is asked for
On a server with short links off, the page SHALL NOT ask for a short link. A page opened at
`localhost` or another address that leads only to its own machine SHALL NOT ask for one either,
since that address is of no use to colleagues.

#### Scenario: Short links are off
- **WHEN** the user shares a board on a server started without the options for short links
- **THEN** the dialog shows the room's link alone, and the page has not asked for a short one
