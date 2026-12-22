# Design

## Context

The prototype on the branch `poc-shape-meanings` settled the list, the icons, the two new forms and the
look of the chooser. It saved no meaning, so a system on the board showed as a rectangle.

## Goals / Non-Goals

**Goals:**
- A shape keeps its meaning through saving, copying, rooms and undo.
- The meaning and the form cannot contradict each other for anyone looking at the board.

**Non-Goals:**
- Meanings a team defines itself, meanings for arrows, a help page and a legend (issue #219).

## Decisions

**The meaning stands beside the form** (ADR-6HXYHFKM). The shape stores what it draws, as before, and
`meaning` for the five whose form a plain shape can have too. Person and document are kinds that no plain
shape has, so the kind says it. Drawing, hit testing and export read the form only and do not change.

**The meaning counts only while the form is its own.** `meaningOf` compares the two, and every reader asks
it. In a room each property keeps its last value, so a pick of "Decision" and a change to an ellipse at the
same moment can leave both; the shape is then a plain ellipse for everybody.

**One list for all choosers.** `KIND_GROUPS` in `styleLists.ts` holds the three groups. `ChoiceMenu` takes
groups with headings; the rows use one `ChoiceRow` per group.

## Risks / Trade-offs

- [The tool's row is about 65 pixels taller and covers more of the board] → Accepted with the prototype.
- [Step and rounded box, system and rectangle look the same] → Intended: a meaning is optional.
