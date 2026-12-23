## ADDED Requirements

### Requirement: Tables in a converted flowchart
A table in a text read as Markdown SHALL be in the diagram as typed, with its pipes and marks, since Mermaid has no
tables in its texts.

#### Scenario: A table goes along as typed
- **WHEN** a box with Markdown on and the lines "| a | b |", "|---|---|" and "| 1 | 2 |" is converted
- **THEN** the diagram shows the three lines as typed
