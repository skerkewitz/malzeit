# Proposal

## Why

A PNG or JPEG of a few kilobytes can declare 30,000 by 30,000 pixels in its header. Each browser
in a room decodes every picture it receives, and decoding one that large can crash the tab, so
one such picture in a room or a shared file can take down everyone's page (issue #37). Neither
the browser nor the server looks at the size a picture declares today.

## What Changes

- The browser refuses a stored picture that declares more than 16,000,000 pixels, wherever it
  reads one: a `.malzeit` file, malzeit's clipboard content, the browser's storage and a room.
  malzeit never stores a larger picture, since its pixel budget goes up to that number.
- A PNG or JPEG the user pastes or drops that declares more than 100,000,000 pixels is refused
  with a message before it is decoded. Below that it is scaled down as before, so camera photos
  of 24 or 48 megapixels still work.
- The server reads the size in the header of a picture put into a room, standard library only,
  and refuses one that declares no size or more than 16,000,000 pixels.

## Capabilities

### New Capabilities

### Modified Capabilities
- `images`: two new requirements, "Pasted pictures with too many pixels" and "Received pictures
  with too many pixels".
- `server`: "Limits on room pictures" also refuses a picture that declares no size or too many
  pixels.

## Impact

`web/src/engine/picture.ts` (the check in `pictureFrom` and in `encodePicture`),
`web/src/engine/engine.ts` (the message), `server/malzeit_server/rooms.py` (reading the header),
their tests and a browser test each for a pasted picture and a file.
