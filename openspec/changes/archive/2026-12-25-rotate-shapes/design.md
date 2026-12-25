# Design

## Context

See proposal.md. How an object holds its angle is in ADR-6J3VPXSA, how a turned text is written and what stays in place in ADR-6J41HDEM.

## Goals / Non-Goals

**Goals:** shapes of every kind and texts turn; a new kind of shape turns without code of its own. **Non-Goals:** scaling (#415), opacity (#416), notes, diagrams and frames at an angle.

## Decisions

**The box of a text is measured**, so `turnable` asks the type for its box and not the object for `w` and `h`.
**What changes the size of something at an angle** makes the change in its own terms and is then put in place by one function (`keptInPlace`, and `resized` for shapes).
**Handles of a form's own** are kept as places before the turn; `boardPlace` and `ownPlace` in `turn.ts` take a place to the board and back.
**The rotate handle of a shape** is further out than that of an image, as the upper connect dot is in between.
**A shape other than Same again** at the end of an arrow is upright, as every new object is.
**Rounding of places** is left alone: a label that grows gets a place with decimals, as anything turned does.

## Risks / Trade-offs

- [A text without a width can be measured a little differently on another machine, if it is in the system's font] → Its middle, and with it its place at an angle, differs by half of that. New texts have a font of malzeit's own.
