## MODIFIED Requirements

### Requirement: Note colours
malzeit SHALL offer six note colours in place of the line colours while the note tool is active
and while only notes are selected (where, see "Style in the inspector" in `inspector` and "What
the quick bar holds" in `quick-bar`): yellow `#ffec99`, orange `#ffd8a8`, pink `#fcc2d7`, purple
`#d0bfff`, blue `#a5d8ff` and green `#b2f2bb`. Yellow SHALL be selected when the page loads. No
widths SHALL be offered for notes. The text in a note SHALL be dark (`#1e1e1e`) in every note
colour.

#### Scenario: Pick a note colour
- **WHEN** the note tool is active and the user clicks pink in the inspector, then places a note
- **THEN** the note is pink

#### Scenario: Back to the pen
- **WHEN** red is the line colour, the user picks the note tool and pink, then picks the pen
- **THEN** the inspector shows the line colours with red selected, and the pen draws in red

### Requirement: Recolour the open note
While a note is open for writing, picking a note colour SHALL change the colour of that note.

#### Scenario: Recolour a note
- **WHEN** the user clicks on a yellow note with the note tool and then picks blue in the inspector
- **THEN** the note turns blue, and stays blue after writing ends

## REMOVED Requirements

### Requirement: Keys go to the note while writing
**Reason**: The keys rule is one requirement for every text field now.
**Migration**: "Keys go into a focused text field" in `page-layout` covers a note open for writing and holds the scenario "Letter in a note".
