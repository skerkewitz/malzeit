# Spec Delta

## MODIFIED Requirements

### Requirement: The page title
The page title SHALL be the board's name, followed by "malzeit", or "malzeit" alone for a board
without a name. The name is the one typed into the name field, or that of the file last saved or
opened, without the extension (see "File name"). While the board has unsaved changes, the
title SHALL start with a mark.

#### Scenario: After a change
- **WHEN** the user opens `architecture.malzeit` and draws a stroke
- **THEN** the title shows "architecture" with the unsaved mark, and after Ctrl+S without it
