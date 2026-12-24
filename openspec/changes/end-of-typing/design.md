# Design

## Context

A press on the board clears the selection at `pointerdown`. The browser sends a field's `change` only after that, when the control
is gone or shows another object. `TextSizeControl.svelte` and `TextWidthControl.svelte` each took the value before the press, with their own
copy of the code; the other fields did not.

## Goals / Non-Goals

**Goals:** one way for all fields of the inspector, also for the fields for position and size that come later (issue #406).

**Non-Goals:** the fields of dialogs, menus and the colour picker; what the inspector shows for a mixed selection.

## Decisions

**An attachment, `typedField.ts`.** `numberField` and `textField` go onto an `<input>` or `<textarea>`, as `tooltip` does. A
component for the field was the alternative; the fields differ in label, look, placeholder and tooltip, which it would all have
to pass through.

**A press is seen before the board sees it.** The attachment listens in the window's capture phase and leaves the field there, so the
value is taken while the selection is still the old one.

**A field for one object belongs to it.** The fields of a frame stand in a `{#key}` with its id and write to that id. So a
name also goes to its frame when the field disappears without a press, as when somebody else's change ends the selection.

**The keys go to an editor that is open on the board.** With the mind map editor open, Escape in the inspector gives it the focus, since
Delete on the board itself would delete the whole map.

**What Escape does with text and numbers** is a decision record of its own.

## Risks / Trade-offs

- [Somebody relies on Escape to take back the name of a node] → One Ctrl+Z does it, and takes a new node away with its name.
