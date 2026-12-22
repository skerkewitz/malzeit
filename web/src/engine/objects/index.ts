// Every type of object the board has, by its name.
import type { BoardObject } from "../types";
import { connector } from "./connector";
import type { ObjectDefinition } from "./definition";
import { frame } from "./frame";
import { image } from "./image";
import { mermaid } from "./mermaid";
import { note } from "./note";
import { shape } from "./shape";
import { stroke } from "./stroke";
import { text } from "./text";

type Definitions = { [K in BoardObject["type"]]: ObjectDefinition<Extract<BoardObject, { type: K }>> };

const DEFINITIONS: Definitions = { stroke, connector, shape, text, note, mermaid, image, frame };

/** The names older versions gave types that are now kinds of another (ADR-6HPC35GD,
 * ADR-6HRP3AY2); the type's check takes them. */
const OLD_NAMES: Record<string, BoardObject["type"]> = { rect: "shape", ellipse: "shape", line: "connector", arrow: "connector" };

/** What `o`'s type says of it. */
export function definitionOf<T extends BoardObject>(o: T): ObjectDefinition<T> {
  return DEFINITIONS[o.type] as unknown as ObjectDefinition<T>;
}

/** The type called `name` in a file or a room, or undefined when malzeit has none. */
export function definitionNamed(name: unknown): ObjectDefinition<BoardObject> | undefined {
  if (typeof name !== "string") return undefined;
  const type = Object.hasOwn(OLD_NAMES, name) ? OLD_NAMES[name] : name;
  return Object.hasOwn(DEFINITIONS, type) ? (DEFINITIONS[type as BoardObject["type"]] as unknown as ObjectDefinition<BoardObject>) : undefined;
}

/** Whether `o` is resized only with its proportions kept: by its type (texts, diagrams) or by its
 * own Keep proportions (move-and-resize spec, "Keep proportions"). */
export function keepsRatio(o: BoardObject): boolean {
  return definitionOf(o).keepsRatio || ("keepRatio" in o && o.keepRatio === true);
}
