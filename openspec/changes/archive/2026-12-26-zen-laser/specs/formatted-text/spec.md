## MODIFIED Requirements

### Requirement: Opening a link in Zen Mode
In Zen Mode (see `page-layout`) Ctrl+click or Cmd+click on a link SHALL open it as "Opening a link" says, whatever tool is active, and
the pointer SHALL be a hand over a link while Ctrl or Cmd is held. No tooltip SHALL show. A drag with Ctrl or Cmd held that starts on a link SHALL pan, and
a click on a box SHALL NOT tick it.

#### Scenario: Open a link in Zen Mode
- **WHEN** a note shows the link "plan", the pen is active, and the user switches Zen Mode on and Ctrl+clicks "plan"
- **THEN** the address opens in a new tab, and Zen Mode stays on

#### Scenario: A box in Zen Mode
- **WHEN** a note shows an empty box and the user Ctrl+clicks it in Zen Mode
- **THEN** the box stays empty
