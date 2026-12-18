# Spec Delta

## REMOVED Requirements

### Requirement: Strokes last for the page visit
**Reason**: Strokes, like every object, now come back after a reload or a closed tab, and can
be saved to a file.
**Migration**: What happens to the board on reload is specified in `board-storage` ("The
board comes back"), saving in `board-files`.
