// Editing a diagram's source from a text box (mermaid-diagrams spec, "Edit the source live"):
// the board gets the source a short pause after the last key, and the whole edit, from the
// first key until the box is left, is one step in the history.
import type { Engine } from "../engine";

/** How long after the last key the diagram is drawn again, in milliseconds. */
export const SOURCE_PAUSE = 300;

export interface SourceEditing {
  /** The text changed; it reaches the board after the pause. */
  input(source: string): void;
  /** The edit ends: the last text reaches the board at once and the change is recorded. */
  end(source: string): void;
}

/** Starts editing the source of the diagram `id`. */
export function editSource(engine: Engine, id: string): SourceEditing {
  engine.editSource(id);
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    input(source) {
      clearTimeout(timer);
      timer = setTimeout(() => engine.setSource(source), SOURCE_PAUSE);
    },
    end(source) {
      clearTimeout(timer);
      engine.setSource(source);
      engine.endEdit();
    },
  };
}
