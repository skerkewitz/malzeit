# Proposal

## Why

The same shape means something else in every diagram, and people pick one without thinking of what it
stands for (issue #218). A prototype of a chooser that names shapes by their meaning was tried and found
good (issue #217).

## What Changes

- The shape chooser offers seven meanings above the plain shapes: start / end, step and decision under
  "What happens", person, system, data store and document under "What exists". The same groups are in
  the tool's row, the quick bar, the inspector and the menu at the end of an arrow drawn from a dot.
- A meaning is saved with the shape and sets its form, not its colour. The controls show it when the shape
  is selected.
- Changing the form by hand takes the meaning away. A plain shape stays plain, and `R` starts with the
  plain rectangle.
- Person and document are two new forms.
- **File format 16.** Older malzeit versions refuse files of it.

## Capabilities

### New Capabilities

- `shape-meanings`: the seven meanings, their forms, and when a shape has one.

### Modified Capabilities

- `shape-tools`: the chooser shows the shapes in three groups; how a kind is changed and shown.
- `board-files`: the meaning in a file.

A meaning is a property of a shape and no new object type. Undo, the clipboard, rooms, export, the eraser
and connectors treat it as any other property or outline, so their specs do not change.

## Impact

- `web/src/engine/shapes.ts`, `style.ts`, `types.ts`, `objects/shape.ts` and `format.ts`.
- `web/src/ui/`: the lists of choices, `ChoiceMenu`, `ToolRow`, `StyleControls`, `ConnectMenu`, `Toolbar`.
- Browser tests that draw where the taller row of shapes now is.
- A new decision record, fixtures of format 16, `README.md`, `docs/vision.md`, `docs/missing-features.md`
  and `docs/ui-philosophy.md`.
