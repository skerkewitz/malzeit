# Design

## Context

An end sticks by a binding: the object's id and the end's place as shares of its box. How far the line is drawn is
derived from the object's outline on every board (ADR-6HRMMRE9).

## Goals / Non-Goals

**Goals:** a stuck end that is drawn at its place, on every route, chosen with a key while drawing and in the inspector afterwards.

**Non-Goals:** a hint with the keys of the present action (#339); ends that stick to the inside of a frame (ADR-6HYDBT6B).

## Decisions

- The binding holds an optional `exact`, and Ctrl sets it (ADR-6J0Y2S6V).
- Ctrl sets it wherever an end sticks, also within reach outside the outline and close to a connection point, so that the
  key has one meaning: exactly here.
- The start takes the state of Ctrl at the press, the end that at the release.
- An elbow takes the same route as one that stops at the outline, so switching an end moves nothing else. Only when its other
  end is in the object's box too does it stay inside, since a way out and back in would be a detour.
- The head's tip is at the place itself, as at a loose end. There is no outline to keep clear of.
- The preview of a new line is drawn with its ends stuck. Until now it ran to the pointer and jumped back to the outline on
  release.
- The text at an end that is drawn inside an object may lie in that object. Outside it, it would stand far from its end.
- Copy style leaves it out: it says what the arrow points at and is no part of its look.

## Risks / Trade-offs

- Who used Ctrl to place an end freely near an outline now gets a line that ends exactly there. That is what was dropped; the inspector
  switches it back.
- An arrow below the object it points into is hidden there. New arrows lie on top, so this takes a change of the order.
