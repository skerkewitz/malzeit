# Design

## Context

The warnings look at objects whose place, size or text changed (ADR-6J145SFH). A fill, an outline or a shadow is none of these, except where a
label gets a form. When None counts is known to the tool already, for the ends of connectors.

## Goals / Non-Goals

**Goals:** the agent hears of a look it asked for and did not get, once.
**Non-Goals:** changing when None counts (ADR-6J3V3P0S); refusing such a change, which is a valid one.

## Decisions

**What is not drawn is compared before and after the change, for each object by itself.** A warning names what is not drawn now and was drawn, or was
not set, before. So a moved shape is not told again, whether the last fill, the last text or the outline was changed does not matter, and
no list of properties to look at is needed.

**One warning for each object.** Outline, shadow and gradient miss the same thing, a fill, and the advice is the same.

**Its place among the others.** A line that was not asked for changes what the drawing says, so it stands above a connector through a text and
most overlaps, and below what runs out of its frame. A missing shadow or gradient alone stands low.

## Risks / Trade-offs

- [An agent takes the fill of a shape away and leaves its shadow set on purpose] → One short warning, once.
