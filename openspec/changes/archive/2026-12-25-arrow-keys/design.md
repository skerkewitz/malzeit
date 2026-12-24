# Design

## Context

A drag with the Select tool changes the objects on screen only, shows them to a room as work in progress, and records one change at the release,
with the stuck ends and the frames that follow from it.

## Goals / Non-Goals

**Goals:** the keys do what a drag does, exactly to the unit.

**Non-Goals:** other step sizes, resizing with the keys.

## Decisions

**A run of presses is a kind of drag in the Select tool.** It moves the objects as they were at its start by the sum of the steps, through the
`movedBy` of a drag, and records them in the same way, so nothing about groups, frames or ends is written twice.

**When a run ends** is in ADR-6J3HXCZ2. `keyboard.ts` keeps the time, as it knows which keys are down.

**A focused control and an open menu keep the arrow keys.** A click on a button does not give it the focus, so the keys go on moving objects after one.

**The quick bar stays.** It hides during a drag, where the pointer would run into it. With the keys it would flicker at each tap, so it follows instead.

**Cropping ends first**, as for any other change of the object.

## Risks / Trade-offs

- [A move is not in the history for half a second] → Everything that records a change, and leaving the page, ends the run first.
