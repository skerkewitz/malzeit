# Proposal

## Why

With objects of different kinds selected, the inspector leaves out settings that some or all of them have (issue #381):
Tidy up beside a diagram, the fonts and Markdown for a note with a shape, and the word on where a loose text gets its
colour. A see-through colour put into the palette is offered a second time under Recently used (issue #382).

## What Changes

- A setting shows when at least one selected object has it, and changes only those objects.
- The line colour, the width and the note colours stay left out for a note together with lines, shapes or texts, as in
  the quick bar. The spec of the inspector now says so.
- Beside a diagram, an image or a frame, a note keeps its note colours in the inspector.
- Tidy up shows for pen strokes also beside a diagram.
- The line on the colour of a loose text shows beside the text colour of a shape.
- Markdown or Plain picked for notes and other objects together holds for new objects of both kinds.
- Recently used leaves out every colour the palette has, whatever its opacity.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `inspector`: "Settings of a mixed selection", "Colours of notes among other objects" and "The colour of the other texts" are
  new; "What the inspector shows" changes.
- `drawing-style`: "Recently used colours" changes.
- `formatted-text`: "Markdown for new objects" changes.

## Impact

- `web/src/ui/`: `styleChoice.ts`, `StyleControls.svelte`, `Inspector.svelte`, `Bar.svelte`, `ColorMenu.svelte`, and
  `applyStyle` in `web/src/engine/engine.ts`. The quick bar, the file format and the server do not change.
- `docs/ui-philosophy.md`.
