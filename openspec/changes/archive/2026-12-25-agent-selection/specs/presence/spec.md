## ADDED Requirements

### Requirement: Who asked for your selection
When a coding agent in the room gets to know what the user has selected (see "Know what a person has selected" in `room-agent`), the user
SHALL see it as they see that it looked at a picture: the small eye at the agent's avatar, and the time in the
avatar's tooltip, beside the time it last looked at a picture. Nobody else SHALL see that the agent asked, nor what was selected. Nobody
SHALL be asked to allow it.

#### Scenario: Claude asks for Stefan's selection
- **WHEN** Stefan, Anna and Claude are in a room and Claude asks what Stefan has selected
- **THEN** Stefan sees an eye at Claude's avatar, which goes by itself, and its tooltip says when Claude saw his selection; Anna sees neither
