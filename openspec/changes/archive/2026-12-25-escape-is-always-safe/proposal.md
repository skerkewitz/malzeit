# Proposal

## Why

Whoever is lost in the page should be able to press Escape until they are back on the plain board (issue #457). Most of this is
true today, but each spec says it only for its own part, so nothing makes a new feature follow it. A drawing tool stays active, and
following a person does not stop.

## What Changes

- One rule and one order for Escape, in `giving-up`; the other specs point to it.
- Escape picks Select when a tool is active and nothing else is going on, also with the tool selection lock on. The lock stays on.
- Escape stops following a person, last of all.
- Escape closes an open popover, such as Grids, before it changes the selection, and a menu or a dialog before what lies under it.
- Escape held down does one thing and not one after the other.
- Escape in the keyboard shortcuts says what to do when lost.
- "This room uses a newer malzeit" is the one named exception.

No key is new: Escape is `leave` in `web/src/engine/keys.ts` and stays so.

Not part of this: what Escape does with a text or a number being typed (ADR-6J34TPM6) and with a drag (ADR-6J3F77ZY).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `giving-up`: the rule, the order and the exception.
- `tool-selection`: Escape picks Select; the lock no longer keeps the tool against it.
- `selection`: Escape and the selection point to the order.
- `presence`: Escape stops following.
- `page-layout`: Escape in Zen Mode points to the order.
- `keyboard-shortcuts`: the words for Escape.

## Impact

- `web/src/engine/`: `keyboard.ts`, `keys.ts`, `engine.ts`; `web/src/room/session.ts`.
- `web/src/ui/`: `Popup.svelte`, `Bar.svelte`, `ConnectMenu.svelte`, `StyleParts.svelte`, `App.svelte`.
- Documents: `README.md`, `docs/ui-philosophy.md`, a new record.
- The server, the file format and the agent's tool do not change.
