# ADR-6J5JK3YK: A shadow starts at the edge of the outline, and Raised and Sunken grow with the object

**Supersedes.** ADR-6J4ZC45P

**Context.** Mockups of programs need buttons that look raised and displays that look sunken (issue #418). A shadow of one's own is needed as well, for a glow or
another light. A canvas can blur a shadow itself, but does so again in every frame, and the board redraws whenever it is panned.

Up to 0.14.0 Raised and Sunken had the same size on every object, and the edge of the fill threw every shadow. On a shape of 840 x 840 with an outline 16 wide, at 34%,
next to nothing of them was seen (issue #493): they were small beside the shape, the outline hid their darkest part, and they were light.

**Decision.**

- A shape or an image has the property `shadow` from format 20: `"raised"`, `"sunken"`, or one object `{x, y, blur, color, inside}`. It is left out for
  none. A list of such objects can follow later without a new meaning for what is saved now.
- Raised and Sunken are saved as names, so their look can be improved for every board. The light comes from above, in three layers each. The numbers are board
  units, and the blur is the standard deviation. The shorter side of the object says how large they are: the first number holds up to 100, the second from 300 on,
  and between them the wide layer changes evenly. The thin ones grow with the root of its growth.

  | Look | Layer | Offset down | Blur | Colour |
  |---|---|---|---|---|
  | Raised | inside, thin | 1 to 1.7 | 0 | `#ffffff66` |
  | Raised | outside, thin | 1 to 1.7 | 1 to 1.7 | `#00000038` to `#00000047` |
  | Raised | outside, wide | 6 to 18 | 7 to 21 | `#0000003d` to `#00000052` |
  | Sunken | inside, thin | 1 to 1.7 | 1 to 1.7 | `#00000047` to `#0000005c` |
  | Sunken | inside, wide | 3 to 9 | 4 to 12 | `#00000033` to `#00000052` |
  | Sunken | outside, thin | 1 to 1.7 | 0 | `#ffffff59` |

- Fill and outline throw a shadow together. One outside starts at the outer edge of the outline, one inside at its inner edge, and each dash of a dashed outline throws its own part.
  This holds for custom shadows too, whose numbers stay as they are.
- Custom is one plain shadow. It starts as the wide layer of the look it was picked from, at the size and strength the object shows, so that nothing jumps. For the shape tool it starts with the smallest.
- The offset stays where it is when the object is turned, as the light does.
- A shape without a fill keeps the setting and draws no shadow. The shadow is cut out below a fill or an outline that lets the board through, and always
  below an image, whose transparency is not known.
- Scaling multiplies the offset and the blur of a custom shadow (ADR-6J4X1K7F). Raised and Sunken go by the new size of the object, as after a resize.
- The opacity of an object or a group fades the shadow with it, as one picture (ADR-6J4VT1RN).
- The board keeps the finished shadow of each object as a picture in device pixels, one for outside and one for inside. All pictures together take at most
  32 million pixels (128 MB), one at most 8 million; what does not fit is blurred by the canvas in each frame. While the board is zoomed the old
  pictures are stretched. 150 ms after the last step they are made anew, for at most 8 ms in each frame.
- The edge of a solid outline around a rectangle or a circle is a path, which throws the shadow. Around other shapes, and with dashes, fill and outline are first drawn on a canvas of their own, and that throws
  it. Shadows share two such canvases. Below an opaque outline a shadow inside goes on, or the fill would show as a thin line between the two.
- Exports do without the pictures: the PNG is blurred by the canvas, the SVG by filters.

**Alternatives.**

- Only the edge of the outline (A). It repairs thick outlines on small shapes, but a large shape at 34% still shows no more than a thin line.
- The edge, and growing without getting darker (B). Raised is clear, Sunken stays faint on a large shape.
- Growing, and darker on every object (C). As clear as this on large shapes, but small buttons, which were right, change too.
- Drawing fill and outline on a canvas of their own for every shape. It is one way instead of two, but after a zoom it took two to three times as long to make the pictures of 500 shadows.
- Growing up to four times. At 100% the shadow of a large panel is then wider than it needs to be seen.
- Custom shadows from the edge of the fill as before. No board would change, but the same numbers would mean another shadow for Custom than for the looks.
- A size that goes by the zoom. The shadow would change while zooming, and an export would have no right size.
- Other looks, from issue #418: one soft dark shadow is the plainest, and hardly seen on a dark panel; a light edge at the top left and a dark one at the bottom right looks like older programs, and its light
  edge is not seen on a white board.
- Custom as a list of shadows. It takes a list to manage in the inspector, for something the two looks already give.
- Other ways to draw them. In milliseconds for each frame while panning 500 shadows in a window of 1920 x 1080, with a graphics card and without: a finished picture per object 13.4 and 22, a picture
  of each blur 15 and 36, the blur of the canvas 41 and 39, no shadows 1.8 and 4. Lines drawn on top of each other instead of a blur were the slowest and showed steps.

**Consequences.**

- Boards from 0.14.0 look different without a change to their files. Raised and Sunken are larger and darker on objects whose shorter side is above 100. Every shadow of a shape with an outline moves out, or in, by half
  the width of the line: hardly seen at 2, clearly at 16.
- The area of an export grows with the shadows.
- Speed against 0.14.0, in turns on the same busy machine without a graphics card. Panning costs the same (500 shadows: 39 ms for each frame in both). After a zoom the pictures of 500 rectangles
  were ready in 244 ms instead of 225 ms, on top of the 150 ms of rest, and those of 100 in the same time as before. Where the shadow needs the canvas of its own, 500 of them took 350 to 640 ms instead of 190 to 224 ms. So a board
  with hundreds of raised diamonds in view can take longer than the half second the specification allows.
- A pen stroke costs the same beside 100 shadows as beside none, because the stroke is drawn on a layer of its own.
- Raised and Sunken cannot be changed in detail. Whoever wants that picks Custom and gets one layer, not three.
- Custom picked for objects of different sizes gives each its own numbers, and the inspector shows them as mixed.
- PNG and SVG differ slightly, as two programs blur. At the places the tests compare, the difference is below 6 of 255.
