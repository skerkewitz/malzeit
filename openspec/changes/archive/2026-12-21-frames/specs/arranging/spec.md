# arranging Specification

## MODIFIED Requirements

### Requirement: Locked objects stay as they are
A locked object SHALL NOT be moved, resized, restyled, written in, erased, deleted, grouped or put
in another place in the drawing order. It SHALL go along when its frame is moved (see `frames`). Connectors SHALL stick to locked objects as to others, and an
end stuck to a moved object SHALL follow it also on a locked connector.

#### Scenario: Select all and delete
- **WHEN** one of three notes is locked and the user presses Ctrl+A and Delete
- **THEN** only the locked note is left

#### Scenario: A locked note is not written in
- **WHEN** the user double-clicks a locked note, and then clicks it with the note tool
- **THEN** it does not open for writing
