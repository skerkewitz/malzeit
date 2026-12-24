# Design

## Context

An elbow without `legs` runs from a stub at each end through one middle segment (ADR-6HRP3AY2). How it runs is derived on
every board from the board's content (ADR-6HRMMRE9), for every connector after every change.

## Goals / Non-Goals

**Goals:** no elbow through the objects it connects where there is room, and no change to any other elbow.

**Non-Goals:** going round other objects; changing elbows the user has shaped; a new property or format version.

## Decisions

- The rule and what it was chosen over are in ADR-6J2TJB5P.
- What counts is the way up to the outlines, without what a head takes off the line, so that a new head never changes the way.
  A line that crosses only the empty corner of an ellipse's box does not run through the ellipse and stays.
- The new way keeps clear of the objects' boxes, not of their outlines, so it does not hug a slanted side.
- A frame is never in the way, nor is an object the elbow stays inside. A free end and an end at a frame keep the direction
  they leave in. An elbow with both ends on one object goes round that one.
- The segments of the new way become `legs` when one is moved, since a `bend` holds only one of them.
- How a connector is drawn is derived again only when it or the outline of an object it sticks to has changed. Until now
  a board derived all of them after every change, which would have cost more with the longer search.

## Risks / Trade-offs

- Boxes less than 24 units apart can still have an elbow through them.
- At some places a dragged box makes the elbow change from one way to another. A rule without memory cannot avoid that.
