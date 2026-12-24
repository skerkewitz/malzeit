# Design

## Context

`objectsStyle` tells the quick bar and the inspector what to offer, and gave up when a note was among other objects.
Changing the objects already leaves alone those that lack a setting.

## Goals / Non-Goals

**Goals:** the inspector shows every setting of a mixed selection; the quick bar stays as it is.

**Non-Goals:** which other styles new objects take over (#392).

## Decisions

- `objectsStyle` collects each setting from the objects that have it. `kind` alone says which colours are offered, and
  the quick bar shows nothing without it. `barStyle` takes the note colours away where notes are not alone.
- A shape's fill shows beside a note: only the line colour and the width are left out in the quick bar's spec as not
  shared, and the fill changes only shapes, as it does beside a text.
- Recently used is filtered when it is shown, so a colour taken out of the palette comes back with its opacity.

## Risks / Trade-offs

- A palette colour with an opacity takes the picker each time it is wanted anew, also malzeit's own such as Red at 50
  percent, which Recently used offered with one click before.
