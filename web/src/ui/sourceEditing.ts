// Editing a diagram's source from a text box (mermaid-diagrams spec, "Edit the source live"):
// the board gets the source a short pause after the last key, and the whole edit, from the
// first key until the box is left, is one step in the history. The engine can end it too, as undo
// and exporting do, and then takes the text that still waits for the pause (ADR-6HZZE9HR). A text that is
// too long for the diagram does not go to the board and is kept in sourceDrafts.ts.
import type { Engine } from "../engine";
import { sourceOf } from "./diagramEdit";
import { drafts, tooLong } from "./sourceDrafts";

/** How long after the last key the diagram is drawn again, in milliseconds. */
const SOURCE_PAUSE = 300;

export interface SourceEditing {
  /** False once the edit ended, whoever ended it. */
  readonly open: boolean;
  /** Whether there is typed text that the board does not have: it waits for the pause, or is too long. */
  readonly waiting: boolean;
  /** The text changed; it reaches the board after the pause. */
  input(source: string): void;
  /** Drops a text that is too long; gives the source to go on with. */
  discard(): string;
  /** Ends the edit: the last text reaches the board at once and the change is recorded. */
  end(): void;
}

/** Starts editing the source of the diagram `id`; `ended` is called when the edit is over. */
export function editSource(engine: Engine, id: string, ended: () => void = () => {}): SourceEditing {
  let open = true;
  let typed: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function take(): string | null {
    clearTimeout(timer);
    const source = typed;
    typed = null;
    return source;
  }

  function send(): void {
    // A drag shows the diagram as it was when the drag began, and would take the text back.
    if (engine.busy()) timer = setTimeout(send, SOURCE_PAUSE);
    else if (typed !== null) engine.setSource(take()!);
  }

  engine.editSource(id, {
    take,
    ended() {
      take();
      open = false;
      ended();
    },
  });

  return {
    get open() {
      return open;
    },
    get waiting() {
      return typed !== null || drafts.has(id);
    },
    input(source) {
      if (!open) return;
      if (tooLong(source)) {
        // The last text that fits still reaches the board after its pause.
        drafts.set(id, source);
        return;
      }
      drafts.delete(id);
      typed = source;
      clearTimeout(timer);
      timer = setTimeout(send, SOURCE_PAUSE);
    },
    discard() {
      drafts.delete(id);
      return typed ?? sourceOf(engine, id);
    },
    end() {
      if (open) engine.endEdit();
    },
  };
}
