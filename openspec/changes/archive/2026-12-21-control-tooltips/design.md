# Design

## Context

The controls sit in about 15 Svelte components, some inside panels that scroll or clip, and a
notice or a panel can stand beside an open modal dialog.

## Decisions

- **One Svelte action and one tooltip element** (`use:tooltip={{ label, key, detail }}`). The
  element is a manual popover, so no panel clips it and no dialog covers it.
- **White.** White and a light blue tint were tried side by side. The tint is the colour of a
  pressed tool, and beside one it reads as a state; "colour on the controls means a state"
  (`docs/ui-philosophy.md`).
- **Above, else below.** Every bar is horizontal today, so the place beside a vertical bar the
  issue asks for has no use yet. A tooltip of the toolbar hangs over the active tool's row; it
  lets clicks through and goes when the pointer leaves the button.
- **The keys shared by several controls are in `keys.ts`**, which the menus read too.
- **Items of an open menu have none**: they show their name and key themselves.
- **The key and the detail are the control's description** from the moment it gets the focus,
  before the tooltip shows, so that a screen reader reads them with the name.
