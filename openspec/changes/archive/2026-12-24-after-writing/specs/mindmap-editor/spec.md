## MODIFIED Requirements

### Requirement: Open the mind map editor
The mind map editor SHALL open on a double-click on a mind map, on Enter with only it selected, on inserting one, and from the quick
bar (see `quick-bar`). It SHALL work on the board itself: the map stays where it is, and the rest of
the page stays usable. A double-click on a node SHALL open it with that node selected, anything else
with the root selected. A locked mind map SHALL NOT open. For a mind map whose source has an error,
the source editor SHALL open instead.

#### Scenario: A mind map with an error
- **WHEN** a mind map's source cannot be drawn and the user double-clicks it
- **THEN** the source editor opens and shows the error
