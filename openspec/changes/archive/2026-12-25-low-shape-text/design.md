# Design

## Context

Everything that sets text in a shape asks `textArea`: drawing, the field over the shape, Grow, converted flowcharts, the
search and the SVG. Recognition makes shapes without text.

## Goals / Non-Goals

**Goals:** one rule for all kinds of shape, the same in the app and the agent's tool; no change where the shorter side is at least 44.

**Non-Goals:** notes, texts, the texts of connectors.

## Decisions

- The rule, and why the shorter side counts: ADR-6J5JYMNH.
- `textMargin` in `shapes.ts` and `text_margin` in `drawn.py` hold it. The insets for round corners, shoulders and sloped sides
  subtract the same value.
- `grownHeight` stays as it is. In a low shape a taller box has a slightly narrower text area; a test over many widths shows that the
  text still fits at the height it finds.

## Risks / Trade-offs

- A polygon's text goes beside its outline only in a place at least 40 wide, as before. Scaling a small polygon across that
  limit still moves its text into the whole box.
