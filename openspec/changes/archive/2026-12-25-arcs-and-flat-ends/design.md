# Design

## Context

A shape is drawn, hit and connected by its outline and placed by its box. For an arc the two differ: the box is that of the
whole ellipse, and much of it can be empty.

## Goals / Non-Goals

**Goals:** knobs, gauges, rings and pie charts from one kind of shape, and flat ends where a line shows an end.

**Non-Goals:** gradients, shadows and rotation; a control in the quick bar; ends set one by one; flat pen strokes.

## Decisions

- Properties, angles and defaults of the arc: ADR-6J3Y3344. Flat ends: ADR-6J3Y33PA.
- An open arc is a loop that goes there and back, so that hit tests, connectors and snapping need no second kind of outline.
- A handle dragged freely gives whole degrees, since a hundredth of a degree is nothing anybody aims at. The inspector takes any number and brings it into
  the range from 0 to below 360.
- On a full ring both handles lie on each other. The end is on top and is the one a drag takes.
- The hole is set in percent in the inspector, up to 99, as people read it; the file has a share.
- Round or flat is one remembered choice for arcs and connectors. The angles and the hole are remembered for no new arc and are not part of a
  style: they say what this arc shows.

## Risks / Trade-offs

- An arrow at an arc may end elsewhere than where it was dropped once the arc gets shorter. It comes back when the arc grows.
