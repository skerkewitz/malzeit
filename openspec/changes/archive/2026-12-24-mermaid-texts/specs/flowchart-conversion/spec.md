# Delta: flowchart-conversion

## MODIFIED Requirements

### Requirement: Labels are text
Labels SHALL become text and never part of the page: a line break stays one, other HTML tags go, and characters
written as entities are those characters, for every name and number Mermaid draws as a sign. A name it does not know stays as
written. A label Mermaid reads as Markdown SHALL be Markdown, in which a sign written as an entity is never a mark.

#### Scenario: HTML in a label
- **WHEN** the user converts a flowchart with the label "one<br>&lt;img src=x&gt; <b>two</b>"
- **THEN** the shape's text is "one", a new line and "<img src=x> two", and nothing was requested or run

#### Scenario: Signs in a label
- **WHEN** the user converts a flowchart with a box "x #copy; y", an arrow "a &mdash; b" and a box "#nope; #8594;"
- **THEN** the texts are "x © y", "a — b" and "#nope; →"
