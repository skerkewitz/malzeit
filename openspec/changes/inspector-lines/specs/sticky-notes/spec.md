# Spec Delta

## MODIFIED Requirements

### Requirement: Note colours
malzeit SHALL offer six note colours in place of the line colours while the note tool is active
and for selected notes (when and where, see `inspector` and "What the quick bar holds" in `quick-bar`): yellow `#ffec99`, orange `#ffd8a8`, pink `#fcc2d7`, purple
`#d0bfff`, blue `#a5d8ff` and green `#b2f2bb`, and all others behind a button (see "The palette" in
`drawing-style`). Yellow SHALL be selected when the page loads. No widths SHALL be offered for notes.

#### Scenario: Pick a note colour
- **WHEN** the note tool is active and the user opens Paper in the inspector and clicks pink, then places a note
- **THEN** the note is pink

#### Scenario: Back to the pen
- **WHEN** red is the line colour, the user picks the note tool and pink, then picks the pen
- **THEN** the inspector's row Line says `#e03131`, and the pen draws in red
