# Design

## Context

An end keeps its place as shares of its object's box. The side an elbow leaves by came from the smallest share, and the
way round the boxes (ADR-6J2TJB5P) starts from that side. The coding agent's tool has the same rule (ADR-6J145SFH).

## Goals / Non-Goals

**Goals:** the side the spec names, the same in every browser and in the tool.

**Non-Goals:** a new property, and a way round boxes that overlap or are closer than 24.

## Decisions

- Distances are shares times the width and height of the object's box, not of the box around its outline: the sampled
  wave of a document ends a little above its box, which would decide between two sides that are as near.
- Distances within a millionth of a unit are the same, and the first of left, right, top and bottom wins. Otherwise
  rounding would choose at the corners, and two browsers with an end moved by different steps could differ.
- An end on a middle line of the box keeps the side its shares give. The alternative, asking whether the end is on a
  connection point of the present outline, needs that point in both implementations, and fails when a corner of a polygon
  is moved: the end is then no longer on the outline, and the elbow would jump to the top.
- One rule for all elbows. With another for shaped ones, an elbow would jump to another side when a segment is dragged.

## Risks / Trade-offs

- Elbows that keep their plain way, because they are shaped by hand or have no room to go round, can run through a box
  now where they did not. More of them stop doing so than start.
