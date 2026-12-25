// The field a text or a note is written in: a plain <textarea> over the canvas
// (ADR-6HK9Y68F). Its owner decides where it sits, and its font and size.
import { applyEdit, keyEdit, writingKey } from "../markdownKeys";
import { familyOf, LINE_HEIGHT, weightOf, type Face } from "../text";

export interface FieldOwner {
  /** Puts the field in place; called when its text changes. */
  place(): void;
  /** Ends writing: on Escape, on Enter in a field of one line, and when the focus moves to another part of the page. */
  finish(): void;
  /** Escape or Enter ended writing; called after `finish`. Not when the focus moved to a control: that
   * may be about to change what the tool makes, and must not go away. */
  ended?(): void;
}

export interface FieldOptions {
  /** The accessible name, such as "Text". */
  label: string;
  /** Whether lines wrap at the field's width, centred (a note) or aligned left (a text with a width), or
   * only at typed breaks (a text without). */
  wrap: boolean | "left";
  /** Whether Enter ends writing instead of starting a line. */
  oneLine?: boolean;
  /** Whether Ctrl+B, Ctrl+I, Enter and Tab help with Markdown now (formatted-text spec, "Formatting
   * keys while writing" and "Writing in a code block"); asked on each key, so the Markdown switch takes effect at once. */
  markdownKeys?: () => boolean;
}

/** The style of a field with text of `fontSize` pixels in `face`, and how much wider than the text's area the field is
 * for it: the browser counts the room after the last letter of a line to it, and the board does not, so that both
 * break and centre the lines at the same places. */
export function lettering(face: Face, fontSize: number): { style: Partial<CSSStyleDeclaration>; room: number } {
  const room = (face.spacing ?? 0) * fontSize;
  return { style: { fontFamily: familyOf(face), fontWeight: weightOf(face), letterSpacing: room ? `${room}px` : "normal" }, room };
}

export class EditField {
  readonly element: HTMLTextAreaElement;
  /** The line above the field that says someone else changed the text, once there is one. */
  private warning: HTMLElement | null = null;

  constructor(
    container: HTMLElement,
    private readonly owner: FieldOwner,
    options: FieldOptions,
  ) {
    const field = document.createElement("textarea");
    field.wrap = options.wrap ? "soft" : "off";
    field.spellcheck = false;
    field.setAttribute("aria-label", options.label);
    Object.assign(field.style, {
      position: "absolute",
      margin: "0",
      padding: "0",
      border: "0",
      outline: "1px dashed #adb5bd",
      background: "transparent",
      resize: "none",
      overflow: "hidden",
      whiteSpace: options.wrap ? "pre-wrap" : "pre",
      overflowWrap: options.wrap ? "anywhere" : "normal",
      textAlign: options.wrap === true ? "center" : "left",
      lineHeight: String(LINE_HEIGHT),
    });
    field.addEventListener("input", () => owner.place());
    field.addEventListener("keydown", (e) => {
      if (e.key === "Escape" || (options.oneLine && e.key === "Enter" && !e.isComposing)) {
        e.preventDefault();
        owner.finish();
        owner.ended?.();
        return;
      }
      if (options.markdownKeys?.()) this.markdownKey(e);
    });
    field.addEventListener("blur", this.onBlur);
    container.append(field);
    this.element = field;
  }

  get value(): string {
    return this.element.value;
  }

  /** Shows `text` and puts the caret at its end. */
  focus(text: string): void {
    this.element.value = text;
    this.owner.place();
    this.element.focus();
    this.element.setSelectionRange(text.length, text.length);
  }

  /** Formats, continues a list or indents code for a writing key (markdownKeys.ts). */
  private markdownKey(e: KeyboardEvent): void {
    const key = writingKey(e);
    if (!key) return;
    const field = this.element;
    const edit = keyEdit(field.value, field.selectionStart, field.selectionEnd, key);
    // Ctrl+B and Ctrl+I mean nothing else in Markdown text, also where they change nothing,
    // such as on a selection of spaces; the browser would open its bookmarks or page info.
    if (edit || key === "bold" || key === "italic") e.preventDefault();
    if (edit) applyEdit(field, edit, document);
  }

  close(): void {
    this.element.removeEventListener("blur", this.onBlur);
    this.element.remove();
    this.warning?.remove();
  }

  /** Shows `message` in a line just above the field, such as "Anna changed this text"
   * (shared-board spec, "A text changed while it is open"). */
  warn(message: string): void {
    if (!this.warning) {
      const line = document.createElement("div");
      line.setAttribute("role", "status");
      line.className = "field-warning";
      Object.assign(line.style, {
        position: "absolute",
        padding: "2px 6px",
        borderRadius: "4px",
        background: "#fff4e6",
        border: "1px solid #f08c00",
        color: "#1e1e1e",
        font: "12px system-ui, sans-serif",
        whiteSpace: "nowrap",
        pointerEvents: "none",
      });
      this.element.after(line);
      this.warning = line;
    }
    this.warning.textContent = message;
    this.placed();
  }

  /** Puts the warning line above the field again; the owner calls it after placing the field. */
  placed(): void {
    if (!this.warning) return;
    const { left, top } = this.element.style;
    this.warning.style.left = left;
    this.warning.style.top = `calc(${top || "0px"} - 24px)`;
  }

  /** Leaving the field for another element of the page finishes writing; switching to
   * another window does not, so a text survives a look at the call. */
  private readonly onBlur = (): void => {
    if (document.hasFocus()) this.owner.finish();
  };
}
