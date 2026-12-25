// Writing a text of a connector (connector-text spec): a field where the text lies. The connector
// on the board stays as it is until the field closes, so that what others change of it meanwhile
// shows; the scene draws it with the text typed so far (engine.ts).
import { toScreen } from "../camera";
import { connectorTexts, withConnectorText, type Writing } from "../connectorText";
import { familyOf } from "../text";
import type { ConnectorObject, TextPlace } from "../types";
import { EditField, type FieldOwner } from "./field";
import { textOf, TextWatch } from "./textWatch";
import type { Tool, ToolContext } from "./tool";

interface Editing {
  field: EditField;
  id: string;
  place: TextPlace;
  /** The text when it opened. */
  original: string;
  /** Whether someone else changes it meanwhile. */
  watch: TextWatch;
}

/** The accessible names of the field. */
const LABELS: Record<TextPlace, string> = { text: "Connector text", startText: "Text at start", endText: "Text at end" };
/** The room for the caret beside a text that has not wrapped, in font sizes. */
const CARET_ROOM = 1;

export class ConnectorWriter implements Tool, FieldOwner {
  readonly cursor = "text";
  private editing: Editing | null = null;
  /** What was written in last. */
  private written: string | null = null;

  constructor(private readonly ctx: ToolContext) {}

  down(): void {}
  move(): void {}
  up(): void {}
  cancel(): void {}
  preview(): void {}

  busy(): boolean {
    return false;
  }

  viewChanged(): void {
    this.place();
  }

  /** Opens the text of the connector `id` at `place`, with the caret at its end. */
  open(id: string, place: TextPlace): void {
    this.finish();
    const connector = this.current(id);
    if (!connector) return;
    const field = new EditField(this.ctx.container, this, { label: LABELS[place], wrap: true, markdownKeys: () => this.current(id)?.markdown === true });
    const original = textOf(connector, place);
    this.editing = { field, id, place, original, watch: new TextWatch(id, original, field, this.ctx, place) };
    this.ctx.editing.add(id);
    field.focus(original);
  }

  /** The text of the object `id` being written, as typed so far, or null. */
  writing(id: string): Writing | null {
    const { editing } = this;
    return editing?.id === id ? { place: editing.place, text: editing.field.value } : null;
  }

  /** A board from the room arrived (TextWatch.received); the connector may have moved. */
  received(changedBy: ReadonlyMap<string, string>): void {
    this.editing?.watch.received(changedBy);
    this.place();
  }

  /** Puts the field where the text lies, as large as the text so far. */
  place(): void {
    const { editing } = this;
    const connector = this.current();
    const writing = editing && this.writing(editing.id);
    if (!editing || !connector || !writing) return;
    // The gap in the line follows the text.
    this.ctx.sceneChanged();
    const label = connectorTexts(connector, this.ctx.measure, writing).labels.find((l) => l.place === editing.place)!;
    const { box, size, lines } = label;
    const view = this.ctx.view();
    // The field wraps where the layout does; a line that has not wrapped yet has room to grow.
    const w = box.w + CARET_ROOM * size;
    const [sx, sy] = toScreen(view, box.x + box.w / 2 - w / 2, box.y);
    Object.assign(editing.field.element.style, {
      left: `${sx}px`,
      top: `${sy}px`,
      width: `${w * view.zoom}px`,
      height: `${Math.ceil(box.h * view.zoom) + 1}px`,
      fontSize: `${size * view.zoom}px`,
      fontFamily: familyOf({ family: connector.font }),
      color: connector.color,
    });
    // Lines the layout broke must not find room in the field for one more word.
    const wrapped = lines.length > writing.text.split("\n").length;
    editing.field.element.style.paddingInline = wrapped ? `${Math.max(0, (CARET_ROOM * size * view.zoom) / 2 - 1)}px` : "0";
    editing.field.element.style.boxSizing = "border-box";
    editing.field.placed();
  }

  finish(): void {
    const { editing } = this;
    if (!editing) return;
    this.editing = null;
    this.written = editing.id;
    editing.field.close();
    this.ctx.editing.delete(editing.id);
    this.ctx.sceneChanged();
    const before = this.current(editing.id);
    if (!before) return;
    const { place, original, watch } = editing;
    // Text of only spaces and line breaks is not kept.
    const typed = editing.field.value;
    const mine = typed.trim() === "" ? "" : typed;
    const conflict = watch.conflict(mine);
    // Until the user chooses, and when they did not change it, the text stays the one the room has.
    if (!conflict && mine !== original && mine !== textOf(before, place)) {
      this.ctx.commit({ kind: "update", items: [{ before, after: withConnectorText(before, place, mine) }] });
    }
    if (conflict) this.ctx.textConflict(conflict);
  }

  ended(): void {
    if (this.written !== null) this.ctx.written(this.written);
  }

  /** The open connector as it is on the board now. */
  private current(id = this.editing?.id): ConnectorObject | null {
    const o = this.ctx.board.objects.find((x) => x.id === id);
    return o?.type === "connector" ? o : null;
  }
}
