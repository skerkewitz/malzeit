## ADDED Requirements

### Requirement: Text on a dark note
The text in a note SHALL be dark (`#1e1e1e`), and white on a dark colour, also while it is written. A see-through
colour SHALL count as it looks on white.

#### Scenario: A dark note
- **WHEN** a note with the text "API" is selected and the user types `#5f3dc4` into the picker's Hex
- **THEN** the note is dark violet and its text is white, and dark again after the user picks yellow

## MODIFIED Requirements

### Requirement: Note colours
malzeit SHALL offer six note colours in place of the line colours while the note tool is active
and while only notes are selected (where, see "Style in the inspector" in `inspector` and "What
the quick bar holds" in `quick-bar`): yellow `#ffec99`, orange `#ffd8a8`, pink `#fcc2d7`, purple
`#d0bfff`, blue `#a5d8ff` and green `#b2f2bb`, and all others behind a button (see "The palette" in
`drawing-style`). Yellow SHALL be selected when the page loads. No widths SHALL be offered for notes.

#### Scenario: Pick a note colour
- **WHEN** the note tool is active and the user clicks pink in the inspector, then places a note
- **THEN** the note is pink

#### Scenario: Back to the pen
- **WHEN** red is the line colour, the user picks the note tool and pink, then picks the pen
- **THEN** the inspector shows the line colours with red selected, and the pen draws in red
