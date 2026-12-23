# ADR-6HZYZN9P: An agent sees a picture of the board that an open tab in the room draws, asked and answered through the room's messages

**Context.** An agent in a room reads the objects (ADR-6HYG7N48), which tells it nothing about what a pen stroke looks
like: handwriting, a circle around a box, a sketched arrow. Nor can it check its own drawing. Something has to turn the
board into a picture. The tool and the server have Python's standard library and nothing else (ADR-6HK9Y1XX), and the
code that draws a board runs in the browser (issue #283).

**Decision.** The open tab of somebody in the room draws the picture, with the code of the PNG export.

- The question and the answer are ordinary messages of the room over the transport there is (ADR-6HPH4VR6). The agent
  posts `look`; the server puts `draw` into the event stream of one tab; that tab posts `drawn` with the PNG as base64;
  the server puts `picture` into the agent's event stream.
- A page says when it joins that it can draw. The server asks only such pages, the one whose user did something last
  first. After 8 seconds, or when the page goes or says it cannot, it asks the next, three at most.
- The tab draws the board as the server has confirmed it, not what is on its screen, which stands still in a hidden tab.
- The longest side is 1568 pixels. A model gets little more out of a larger picture, and an agent that needs detail asks for a
  frame or an area.
- The server passes the picture on and keeps nothing of it.
- Nobody is asked to allow a picture, since the agent can read every object anyway. The people in the room see that it
  looked: an eye at its avatar for a few seconds, and the time in the tooltip.

**Alternatives.** Drawing in the agent's tool: works with no tab open, but a drawing library is a dependency, and a
second drawing code beside the app's would show something else than malzeit does. A headless browser on the
agent's machine: exact, but has to be installed. A request of its own that waits at the server until the picture is there, and
a PUT for the PNG: saves the third that base64 adds, but is a second way for data to travel beside the messages, with
a waiting thread for each. Asking every tab at once: quicker when one hangs, but each picture would cost everybody work.
Asking the people for permission each time: a question in the middle of a call about something the agent can mostly read.

**Consequences.** Somebody has to have the room open in a browser; without one the tool says so. Drawing costs that
person's machine a moment, which is why the server limits how many pictures a room gives. The server still does not know what the
objects are. A picture goes to the company that runs the agent's model, as what it reads does. A page older than this
does not say that it can draw and is not asked. This amends ADR-6HYG7N48, whose agent did not see the
picture and whose server was unchanged.
