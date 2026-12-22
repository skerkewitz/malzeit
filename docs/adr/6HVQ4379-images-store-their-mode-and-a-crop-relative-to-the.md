# ADR-6HVQ4379: Images store their mode and a crop relative to the box (format 12)

**Context.** Images get the modes Fill, Fit and Crop (#161, built in #164, with Reset in #167).
Fill and Fit follow from the box and the picture's size alone; Crop needs to know where the
picture lies, which the user sets by moving and scaling it. That place has to be saved in the
file of ADR-6HK9Y5RS and shared in a room, where the last value of a property wins and each
property is changed on its own (ADR-6HM0645P). Every format a release writes has to be read by
every later one, so the shape of the stored crop is hard to change afterwards.

**Decision.**

- An image may hold `fit`, `"fit"` or `"crop"`. Fill is the absence of `fit`, so an image of an
  older file is in Fill. Its box has its picture's proportions, so it looks as before.
- An image in Crop holds `crop`: `{ x, y, w, h }`, the box the whole picture is drawn into, with
  `x` and `y` measured from the image's top left corner and all four in canvas units. It is
  required with `fit: "crop"`, and `w` and `h` are above zero. With Fill or Fit an image holds no
  `crop`.
- Format version 12 holds images this way. Older versions have no step up: no image of theirs
  has these properties.
- Resizing a single cropped image keeps the picture where it is on the board and writes a new
  `crop`. A transform of several objects scales the crop with the box, keeping the picture's
  proportions.

**Alternatives.**

- The picture's place in board coordinates. Moving an image would change its crop as well, and
  in a room a move and a crop by two people would be changes to two properties that have to
  agree; one wins only for its own property and the picture would jump.
- The crop as shares of the picture (left, top, right and bottom between 0 and 1), as many
  design tools keep it. The numbers would not change with the image's size, but drawing,
  hit-testing and export would need the picture's pixel size first, which is not there while the
  picture loads, and the place of the box inside a scaled picture would be harder to keep
  when only the box is resized.
- `fit: "fill"` written for every image. It would make every board of format 12 differ from the
  same board in format 11 for no gain.

**Consequences.** A move or a copy of an image leaves its crop as it is, and a crop and a move by
two people in a room do not get in each other's way. The crop does not depend on the picture's
pixels, so a cropped image draws its box and outline before its picture has loaded. A crop stays
valid if the image is scaled by a group: the transform rewrites it. Malzeit releases before
format 12 cannot open a board that holds it, as with every new format (ADR-6HRH9KN6).
