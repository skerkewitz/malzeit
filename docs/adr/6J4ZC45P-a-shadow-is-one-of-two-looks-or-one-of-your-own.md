# ADR-6J4ZC45P: A shadow is one of two looks or one of your own, and is drawn from a finished picture per object

**Context.** Mockups of programs need buttons that look raised and displays that look sunken (issue #418). A canvas can blur a shadow
itself, but does so again in every frame, and the board redraws whenever it is panned. A shadow of one's own is needed as well, for a glow or another light.

**Decision.**

- A shape or an image has the property `shadow` from format 20: `"raised"`, `"sunken"`, or one object `{x, y, blur, color, inside}`. It is left out for
  none. A list of such objects can follow later without a new meaning for what is saved now.
- Raised and Sunken are saved as names, so their look can be improved for every board. The light comes from above, in three layers each. The numbers are board
  units, and the blur is the standard deviation:

  | Look | Layers: offset down, blur, colour |
  |---|---|
  | Raised | inside 1, 0, `#ffffff66`; outside 1, 1, `#00000038`; outside 6, 7, `#0000003d` |
  | Sunken | inside 1, 1, `#00000047`; inside 3, 4, `#00000033`; outside 1, 0, `#ffffff59` |

- Custom is one plain shadow. It starts as the wide layer of the look it was picked from.
- The offset stays where it is when the object is turned, as the light does.
- A shape without a fill keeps the setting and draws no shadow. The shadow is cut out below a fill that lets the board through, and always
  below an image, whose transparency is not known.
- Scaling multiplies the offset and the blur of a custom shadow (ADR-6J4X1K7F). Raised and Sunken stay the same on every object.
- The opacity of an object or a group fades the shadow with it, as one picture (ADR-6J4VT1RN).
- The board keeps the finished shadow of each object as a picture in device pixels, one for outside and one for inside. All pictures together take at most
  32 million pixels (128 MB), one at most 8 million; what does not fit is blurred by the canvas in each frame. While the board is zoomed the old
  pictures are stretched. 150 ms after the last step they are made anew, for at most 8 ms in each frame.
- Exports do without the pictures: the PNG is blurred by the canvas, the SVG by filters.

**Alternatives.**

- Look A, one soft dark shadow (raised: outside 3 down, blur 4, `#00000047`; sunken: inside 3 down, blur 3, `#00000052`). It is the plainest, and hardly seen on a dark panel.
- Look B, a light edge at the top left and a dark one at the bottom right (raised: outside 3, 3, blur 3, `#0000004d`, and -3, -3, blur 3, `#ffffff80`;
  sunken: the same inside, the light one `#ffffff66`). It looks like older programs, and its light edge is not seen on a white board.
- Custom as a list of shadows. It takes a list to manage in the inspector, for something the two looks already give.
- Other ways to draw look C, in milliseconds for each frame while panning a window of 1920 x 1080. Two runs each in headless Chromium, with an RTX 4070 and without a graphics card:

  | Way | 100, card | 500, card | 100, no card | 500, no card |
  |---|---|---|---|---|
  | No shadows | 1.1 / 0.8 | 1.8 / 1.8 | 2.1 / 1.9 | 4.1 / 4.0 |
  | Finished picture per object | 1.9 / 1.9 | 13.4 / 13.4 | 12.0 / 14.1 | 22.0 / 22.3 |
  | Picture of each blur | 2.8 / 2.8 | 14.8 / 15.5 | 17.4 / 17.8 | 36.4 / 35.2 |
  | Blur of the canvas | 10.2 / 9.6 | 41.6 / 40.2 | 19.2 / 18.8 | 38.7 / 39.5 |

  Lines drawn on top of each other instead of a blur were the slowest and showed steps.

**Consequences.**

- These numbers are from the prototype. The finished code pans 500 shadows in 11 to 13 ms with the card and in 26 to 27 ms without, in runs on a quiet machine; 100 took 13.6 to 14.6 ms without the card.
- After a zoom, the pictures of 100 shadows take 55 ms of work without a graphics card, spread over 150 ms, and those of 500 take 76 to 81 ms over 320 to 370 ms.
  With the card the work was 11 to 23 ms and 24 to 66 ms. Until then the shadows are a little soft or coarse.
- A pen stroke costs the same beside 100 shadows as beside none (1.2 to 1.3 ms for each frame without a graphics card), because the stroke is drawn on a layer of its own.
- Raised and Sunken cannot be changed in detail. Whoever wants that picks Custom and gets one layer, not three.
- PNG and SVG differ slightly, as two programs blur: on the test picture 1,119 of 1.27 million pixels differ by more than 8 of 255.
