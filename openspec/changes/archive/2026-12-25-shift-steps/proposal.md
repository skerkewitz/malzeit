# Proposal

## Why

With Shift held a step gets finer in the width control and larger in the colour picker and for the arrow keys on the
board, so whoever has learnt Shift in one place gets the opposite in the next (issue #450). In the inspector's number
fields Shift does nothing.

## What Changes

- Shift always takes the larger step. In the width control that is two stops, for a click, a drag, the wheel and the arrow keys.
- Fine widths move from Shift to Ctrl (Command on macOS), which already means "without snapping" on the board: steps of 0.1.
  Ctrl with the wheel over the control zooms neither the page nor the board.
- In a field for a number, Shift with the up or down arrow key goes ten steps.
- The rule stands in `keyboard-shortcuts`, and the controls point there. The keyboard shortcuts and the width control's tooltip say it.
- No key gets a command: these are held keys inside controls, which `web/src/engine/keys.ts` lists in `HELD_KEYS`
  (ADR-6J3JVQRP). No other use of Ctrl or Shift exists in these controls.

Not part of this: what Shift and Ctrl do while drawing, moving and resizing on the board.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-shortcuts`: the rule for Shift and Ctrl in steps, and the overview's words for them.
- `drawing-style`: the width control's keys; the colour picker points to the rule.
- `inspector`: larger steps in a field for a number.
- `move-and-resize`: the arrow keys point to the rule; nothing changes for the user.

## Impact

- `web/src/ui/WidthControl.svelte`, `typedField.ts`, `ShortcutsDialog.svelte`; `web/src/engine/keys.ts` and `index.ts`.
- Documents: `docs/ui-philosophy.md`, `docs/glossary.md`, a decision record (ADR-6J3YG1G5).
- The server, the file format and the agent's tool do not change.
