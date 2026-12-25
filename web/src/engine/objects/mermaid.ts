// A Mermaid diagram: its source, and the box its drawing is fitted into.
import { diagramName } from "../kindNames";
import { isLook, withLook } from "../diagramLooks";
import { MAX_SOURCE } from "../mermaid";
import type { MermaidObject } from "../types";
import { boxed } from "./boxed";
import { boxIn } from "./checks";
import type { ObjectDefinition } from "./definition";

export const mermaid: ObjectDefinition<MermaidObject> = {
  ...boxed,
  check(raw) {
    const { id, source, look = "plain" } = raw;
    const box = boxIn(raw);
    if (!box || typeof source !== "string" || source.length > MAX_SOURCE || !isLook(look)) return null;
    return withLook({ id, type: "mermaid", ...box, source }, look);
  },
  draw: (painter, o) => painter.diagram(o),
  look: "own",
  keepsRatio: true,
  opens: true,
  name: (o) => diagramName(o.source),
  words: (o) => o.source,
  reads: (o) => [{ place: "text", text: o.source }],
};
