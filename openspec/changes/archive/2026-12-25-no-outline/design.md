# Design

## Context

`outline` holds `dashed` or `dotted` and is left out for solid. In a room the last value of each property wins
(ADR-6HM0645P), so a rule about two properties cannot be kept by refusing changes.

## Goals / Non-Goals

**Goals:** no line where None is chosen, and no shape that cannot be seen or found.

**Non-Goals:** arcs, flat ends, gradients and shadows; a control in the quick bar.

## Decisions

- `none` is stored as picked, and whether it counts is worked out on reading (ADR-6J3V3P0S). `isFilled`, `canLackOutline`,
  `outlineOf` and `outlineWidth` in `shapes.ts` are the only places that know the rule.
- A text of blanks alone is none, since it cannot be seen. A see-through fill is a fill, as it is for hitting.
- A shape without fill and outline is hit at the box around its words, not at the whole area they are laid out in: a large
  area with a small word would otherwise take the clicks of what lies behind it.
- The width of the line around a target is 0 without an outline, which leaves no gap at the ends of connectors. Whether an
  end is near a shape is asked of its form, apart from what a click hits.
- Paste style asks whether a shape could do without an outline with the fill it is about to get.

## Risks / Trade-offs

- A shape whose fill was taken away shows a solid outline, and None comes back with the next fill or text. That is the price
  of not changing a property nobody picked.
