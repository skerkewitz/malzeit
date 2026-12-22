# Spec Delta

## MODIFIED Requirements

### Requirement: Any text as a name
Any text SHALL be possible, also characters
that mean something in Mermaid's syntax, and renaming SHALL keep the node's shape and branch. Except
for the marks of "Markdown in a name" and the backslashes of "Marks that stay plain signs", every
sign SHALL show as typed, those of Markdown's headings, lists, links and strike-through included.

#### Scenario: Brackets in a name
- **WHEN** the user names a node `Food (all) [new]`
- **THEN** the node shows exactly that text, in the shape it had

#### Scenario: Names that only look like Markdown
- **WHEN** the user names nodes `2*3*4`, `snake_case_x`, `- dash` and `1. one`
- **THEN** each node shows exactly that text, without formatting

## ADDED Requirements

### Requirement: Markdown in a name
In a name, text between two stars or two underscores on each side SHALL show bold, between one on
each side italic, between three stars on each side both, and between backticks as code. The source
SHALL keep these marks as typed. Code that holds brackets, quotes, `<`, `>` or other signs Mermaid
cannot take inside code SHALL show as typed, with its backticks.

#### Scenario: Bold and italic in a name
- **WHEN** the user names a node `**Food** and _drink_`
- **THEN** the node shows "Food and drink" with "Food" bold and "drink" italic, and the source holds `**Food** and _drink_`

#### Scenario: Code in a name
- **WHEN** the user names one node `` `npm ci` `` and another `` `f(x)` ``
- **THEN** the first shows "npm ci" as code, and the second shows its backticks and brackets as typed

### Requirement: Marks that stay plain signs
A mark in a name SHALL count only at the edge of a word: no letter or digit right before the opening
one or right after the closing one, and no space on its inner side. A backslash right before a star,
an underscore or a backtick SHALL make it a plain sign and SHALL NOT show itself.

#### Scenario: A star that stays a star
- **WHEN** the user names a node `\*new\*`
- **THEN** the node shows "*new*" with plain stars

### Requirement: Open a name with its marks
A name SHALL open with its marks. A star, an underscore or a backtick that shows as a plain sign
SHALL open with a backslash where it would otherwise format, and without one elsewhere. Confirming
the name SHALL keep how the node looks, also for names saved before Markdown counted.

#### Scenario: Open a bold name
- **WHEN** a node's source is `**Food**` and the user presses F2, adds " now" and presses Enter
- **THEN** the field opened with `**Food**`, and the node shows "Food now" with "Food" still bold

#### Scenario: A name saved with stars
- **WHEN** a map saved by an older version shows a node as "**d**" with its stars, and the user presses F2, adds "!" and presses Enter
- **THEN** the field opened with `\*\*d\*\*`, and the node shows "**d**!" with its stars
