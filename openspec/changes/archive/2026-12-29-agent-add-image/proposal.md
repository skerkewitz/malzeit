# Proposal

## Why

An agent works with screenshots, charts and pictures of a project, but it cannot show one in the room: its tool takes only the pictures of images that
are on the board already (issue #540).

## What Changes

- `add` of an image in the agent's tool takes a `file`: the path of a PNG or JPEG on the user's machine. The tool puts the picture into the room and
  then adds the image, as a browser does.
- Without a size the image gets the one it would have when a person pastes the picture at 100% zoom. With a width or a height the other follows.
- `--try` checks the file and says how large the image would be, and uploads nothing.
- The tool refuses a picture that a room does not take and says why. It does not make pictures smaller.
- What a photo's metadata tells, such as where it was taken, does not go to the room.
- The browser app gives a JPEG that a camera turned the proportions it shows when it crops or exports the image. Until now no such picture came to a board,
  since the browser makes every pasted picture anew.
- `SKILL.md` says that the agent uploads only files its user asked for.

No key is new or changed.

Not part of this: making pictures smaller, other formats, saving a picture from the board (issue #295).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `room-agent`: "Add an image from a file" and the four requirements after it, on what does not go to the room, the size, the proportions and what is refused, are new; "Try a change" tells the size of images.
- `images`: "Pictures that a camera turned" is new.

## Impact

- `agent/malzeit-room/`: `board.py`, `room.py`, a new `pictures.py`, `SKILL.md`.
- `web/src/engine/picture.ts`: the size of a JPEG.
- The server, the messages and the file format do not change.
