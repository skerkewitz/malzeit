# Proposal

## Why

The inspector's heading says "Selection, 1 object" (issue #304). A sticky note and a rectangle can look much
alike, and the heading does not tell which of them is selected. People also have no way to name one exact
object to somebody else or to a coding agent, although every object has an ID.

## What Changes

- The heading says what is selected: "Sticky note", "Flowchart (Mermaid)", "3 sticky notes", or "5 objects" with
  the kinds in the tooltip. A frame, a diagram, an image and locked objects get the heading too.
- One object shows the first eight characters of its ID. A click copies them.
- Every type of object names itself in its definition in the engine, so a new type cannot be left without a name.
- The section of an image is called Details, as the heading above it says Image already.
- The skill of the coding agents' tool says that people name objects this way. The tool takes the start of an ID already.
- The file format, rooms and the server do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `inspector`: "What is selected" and "The short ID" are new; "Collapse all groups" names the new heading.

## Impact

- `web/src/engine/objects/` and the new `web/src/engine/kindNames.ts`; `Inspector.svelte`, `StyleGroups.svelte`,
  the new `SelectionHeading.svelte`, `ObjectId.svelte` and `selectionName.ts`.
- `agent/malzeit-room/SKILL.md`, `README.md`, `docs/ui-philosophy.md`.
