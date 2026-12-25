# Design

## Context

The inspector read the style of the selection when the engine sent a new state, which it does after a finished change and not
during a drag. The fields for the position read theirs after every drawn frame.

## Goals / Non-Goals

**Goals:** one way for all settings to follow a drag, one's own or somebody else's, that costs little in a frame that changes
none of them.

**Non-Goals:** a preview of a number while it is typed (issue #496); the quick bar and the popovers' other settings.

## Decisions

- After each drawn frame the inspector takes the selected objects as they show. If they are the same objects as before it
  stops there. Otherwise it works out their style, and only a style that differs makes the controls new. The engine hands out
  its own objects for this, not copies.
- The style is still read anew with every state of the engine as well, so that a field has the present value at once
  after a change or the end of a preview. Issue #496 needs that for Escape.
- A field for a number takes what it shows from the attachment that handles the typing in it, which alone knows whether
  something is typed. All number fields then keep a typed number in the same way.
- A frame's grids are changed as a whole list. The numbers show what a drag makes of them, and a change starts from
  the list on the board, so that a number from somebody's unfinished drag never gets recorded.

## Risks / Trade-offs

- A setting can come or go during a drag, as the place of a connector's end does while it sticks to something.
