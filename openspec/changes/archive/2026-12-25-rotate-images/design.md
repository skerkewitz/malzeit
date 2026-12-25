# Design

## Context

See proposal.md. How an object holds its angle, and what goes by which box, is in ADR-6J3VPXSA.

## Goals / Non-Goals

**Goals:** rotation in the engine for any object with a box, offered on images. **Non-Goals:** rotating texts and shapes (#279), mirroring.

## Decisions

**A selection turns as a whole**, also by the commands, about the middle of the box around it. A single object turns about its own middle.
**The steps of Shift** are those of the angle itself for a single object, so that it gets back to exactly level, and of the
turn for several, which can have different angles.
**Free angles are rounded to a tenth of a degree**, as the inspector shows them.
**The handle's frame** turns with a single object at an angle. Around several objects it turns during the drag and is upright afterwards.
**At an angle nothing snaps while resizing**, as no side runs along a line it could snap to.
**W and H** in the inspector are the sides of a single object at an angle, X and Y the corner of the upright box around it, which snapping and aligning use too.
**The rotate handle stays while cropping**; the turn is part of the one change that cropping makes.

## Risks / Trade-offs

- [Shift+R and Shift+L picked a tool before] → R and L still do.
- [An elbow at 45° has no nearest side] → It leaves across, on the page and in the tool alike.
