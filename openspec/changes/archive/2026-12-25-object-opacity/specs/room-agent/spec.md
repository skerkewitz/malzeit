## ADDED Requirements

### Requirement: Opacity from the tool
The tool SHALL take `opacity` for every object but a frame, and `groupOpacity`, with a value for each group by its name, both from 0 to 1.
It SHALL refuse a value outside that and a group the object is not in.

#### Scenario: An agent fades a group
- **WHEN** an agent adds two shapes in the group "panel" with `"groupOpacity": {"panel": 0.4}`
- **THEN** everyone in the room sees the group at 40%
