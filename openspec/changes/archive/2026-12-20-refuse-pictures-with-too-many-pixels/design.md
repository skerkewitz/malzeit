# Design

## Context

Every stored picture the browser reads goes through `pictureFrom` in
`web/src/engine/picture.ts`, which already reads the width and height from the PNG IHDR chunk or
the JPEG start-of-frame segment: `.malzeit` files and clipboard content (`format.ts`), the
browser's storage (`ui/pictureStore.ts`) and a room's server (`room/pictures.ts`). Only pictures
that came through it are decoded for drawing. A pasted or dropped picture takes another path,
`encodePicture`, which decodes the raw file first and scales it to the pixel budget
(`maxPixels`, 4,000,000 by default, at most 16,000,000 on the tuning panel's slider). The server
checks a room picture's type, bytes and hash in `check_picture` (`rooms.py`).

## Goals / Non-Goals

**Goals:** no page decodes a picture that declares a size that can crash it, whoever sent it.

**Non-Goals:** limits for GIF, WebP or other formats a user may paste; the browser reads those
itself, and only the person's own tab is at risk. They are re-encoded as PNG or JPEG within the
budget before anyone else sees them.

## Decisions

- **16,000,000 pixels for stored pictures.** It is the top of the `maxPixels` slider, so no
  picture malzeit made is refused. One constant on each side (`MAX_PICTURE_PIXELS`).
- **100,000,000 pixels for pasted and dropped pictures.** A 16,000,000 cap there would refuse
  ordinary camera photos (24 and 48 megapixels) that work today. 100 million pixels is about
  400 MB decoded, which keeps the 30,000 by 30,000 picture of the issue out. Stefan chose this
  over refusing above 16 million and over no cap.
- **The message for a pasted picture** follows the other refusals of a pasted picture: the
  engine's `say`, one line naming the limit, like "larger than 4 MB, even made smaller".
- **A received picture that is refused is treated like any other unreadable picture:** a file
  or clipboard content is refused as `invalid`, a room image stays a grey box. No new message.
- **The server reads the header with the same walk as the browser** (PNG IHDR at offset 16,
  JPEG segments to the first SOF marker), with `int.from_bytes` and no library. A picture whose
  size cannot be read is refused too, since the browser could not show it either.

## Risks / Trade-offs

- [A JPEG whose start of frame comes after more than 4 MB of metadata] → it is above the
  picture size limit anyway.
- [A header that lies smaller than the data] → the decoder uses the header's size, so the
  decoded image is no larger than declared.
