# text-tool delta

## ADDED Requirements

### Requirement: Ticking a box in a text
A box in a text with Markdown on SHALL be ticked and unticked as one in a note, and the pointer SHALL
show the same on it (see "Ticking a box" and "What the pointer shows on a box" in `sticky-notes`). A
box in a locked text SHALL NOT be ticked; one in a grouped text SHALL.

#### Scenario: Tick a box in a text
- **WHEN** a text shows an empty box before "slides", Select is active and the user rests the pointer on the box and Ctrl+clicks it
- **THEN** a hand and the tooltip "Tick" show before the click, and after it the box is ticked and the selection does not change

#### Scenario: A box in a locked text
- **WHEN** a text with an empty box is locked and the user Ctrl+clicks the box
- **THEN** the box stays empty
