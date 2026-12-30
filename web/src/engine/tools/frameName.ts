// Writing the name of a frame where it stands, in a field that looks like its tab (frames spec). One operation is
// recorded when the field closes.
import { toScreen } from "../camera";
import { frameLineWidth } from "../frameLook";
import { isFrame } from "../frames";
import { MAX_FRAME_NAME, TAB_HEIGHT, TAB_PAD, tabColors, TITLE_SIZE } from "../objects/frame";
import { LINE_HEIGHT } from "../text";
import type { FrameObject } from "../types";
import { EditField, type FieldOwner } from "./field";
import type { Tool, ToolContext } from "./tool";

export class FrameNamer implements Tool, FieldOwner {
  readonly cursor = "text";
  private editing: { field: EditField; id: string } | null = null;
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

  /** Opens the name of the frame `id`, all of it selected. */
  open(id: string): void {
    this.finish();
    const frame = this.frame(id);
    if (!frame) return;
    const field = new EditField(this.ctx.container, this, { label: "Frame name", wrap: false, oneLine: true });
    field.element.maxLength = MAX_FRAME_NAME;
    this.editing = { field, id };
    this.ctx.editing.add(id);
    this.ctx.sceneChanged();
    field.focus(frame.name);
    field.element.select();
  }

  place(): void {
    const frame = this.editing && this.frame(this.editing.id);
    if (!this.editing || !frame) return;
    const { element, value } = this.editing.field;
    const [x, y] = toScreen(this.ctx.view(), frame.x - frameLineWidth(frame) / 2, frame.y - frameLineWidth(frame) / 2);
    const { fill, ink } = tabColors(frame);
    Object.assign(element.style, {
      left: `${x}px`,
      top: `${y - TAB_HEIGHT}px`,
      width: `${Math.ceil(Math.max(60, this.ctx.measure(value, TITLE_SIZE) + TITLE_SIZE) + 2 * TAB_PAD)}px`,
      height: `${TAB_HEIGHT}px`,
      boxSizing: "border-box",
      padding: `${(TAB_HEIGHT - TITLE_SIZE * LINE_HEIGHT) / 2}px ${TAB_PAD}px`,
      fontSize: `${TITLE_SIZE}px`,
      color: ink,
      background: fill,
    });
  }

  finish(): void {
    if (!this.editing) return;
    const { field, id } = this.editing;
    this.editing = null;
    this.written = id;
    field.close();
    this.ctx.editing.delete(id);
    const before = this.frame(id);
    // An empty name leaves the one it had.
    const name = field.value.replace(/\s+/g, " ").trim();
    if (before && name && name !== before.name) this.ctx.commit({ kind: "update", items: [{ before, after: { ...before, name } }] });
    this.ctx.sceneChanged();
  }

  ended(): void {
    if (this.written !== null) this.ctx.written(this.written);
  }

  private frame(id: string): FrameObject | null {
    const o = this.ctx.board.objects.find((x) => x.id === id);
    return o && isFrame(o) ? o : null;
  }
}
