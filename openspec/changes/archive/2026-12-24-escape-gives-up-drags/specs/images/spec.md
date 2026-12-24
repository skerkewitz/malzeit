# images

## ADDED Requirements

### Requirement: Escape during a drag while cropping
While an image is cropped, Escape during a drag SHALL give up only that drag (see `giving-up`); what was dragged before SHALL stay and
cropping SHALL go on.

#### Scenario: Give up a drag while cropping
- **WHEN** the user moves the picture, moves it again and presses Escape before letting go, and then presses Escape once more
- **THEN** the picture is where the first drag put it, and cropping ends with the second Escape
