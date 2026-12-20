## REMOVED Requirements

### Requirement: Image changes in the history
**Reason**: How an object type meets a rule for every type goes into that rule's spec
(ADR-6HPH4WQX).
**Migration**: Moved unchanged to "Image changes in the history" in `undo-history`.

### Requirement: Style leaves images alone
**Reason**: How an object type meets a rule for every type goes into that rule's spec
(ADR-6HPH4WQX). `drawing-style` also contradicted it.
**Migration**: See "Style applies to the selection" in `drawing-style`, which now names images
and has the scenario "Recolour a mixed selection".

### Requirement: Copied images keep their pictures
**Reason**: How an object type meets a rule for every type goes into that rule's spec
(ADR-6HPH4WQX).
**Migration**: Moved unchanged to "Copied images keep their pictures" in `clipboard`.
