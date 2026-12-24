<script lang="ts">
  // The source editor (mermaid-diagrams spec, "Source editor panel"): a panel over the page, which stays
  // usable (ADR-6HZZE9HR); moved by its title bar, resized at its corner. The whole edit, from opening to
  // closing, is one step in the history, and whatever ends the edit closes the panel. It opens
  // beside the diagram when there is room, so that the diagram stays in sight. A click on a part of the
  // diagram puts the cursor at its source ("From the drawing to the source"). A <dialog> that is
  // not modal, so that its keys are not the board's (boardEvents.ts).
  import { onDestroy, onMount, untrack } from "svelte";
  import type { Area, Engine, EngineState } from "../engine";
  import { sourceOf } from "./diagramEdit";
  import { partAt } from "./drawnNodes";
  import { KEYS } from "./keys";
  import { popoverPlace, type Point } from "./placement";
  import { editSource, type SourceEditing } from "./sourceEditing";
  import { drafts, tooLong } from "./sourceDrafts";
  import SourceField from "./SourceField.svelte";
  import TooLong from "./TooLong.svelte";
  import { tooltip } from "./tooltip.svelte";

  let {
    engine,
    state: es,
    id,
    board,
    near = null,
    at = null,
    onclose,
  }: {
    engine: Engine;
    state: EngineState;
    /** The diagram; it is the one selected object. */
    id: string;
    /** The diagram on screen, in pixels from the window's top left corner, to open beside. */
    near?: Area | null;
    /** The board's element, whose clicks lead to the source. */
    board: HTMLElement;
    /** Where the double-click was that opened the editor, from the board's corner. */
    at?: Point | null;
    /** The editor closed on the diagram `id`. */
    onclose: (id: string) => void;
  } = $props();

  let dialog: HTMLDialogElement | undefined = $state();
  let field: SourceField | undefined = $state();
  let shown = untrack(() => sourceOf(engine, id));
  let text = $state(untrack(() => drafts.get(id) ?? shown));
  let editing: SourceEditing | null = null;
  const long = $derived(tooLong(text));
  const error = $derived(!long && es.diagram?.id === id ? es.diagram.error : null);
  const tool = untrack(() => es.tool);

  onMount(() => {
    editing = editSource(engine, id, () => onclose(id));
    if (dialog && near) {
      const rect = dialog.getBoundingClientRect();
      const room = { w: window.innerWidth, h: window.innerHeight };
      const at = popoverPlace(near, { w: rect.width, h: rect.height }, room, { top: 8, bottom: 8 }, near.y + near.h);
      // Only beside: the middle of the window when it would cover the diagram.
      const covers = at.x < near.x + near.w && at.x + rect.width > near.x && at.y < near.y + near.h && at.y + rect.height > near.y;
      if (!covers) Object.assign(dialog.style, { margin: "0", left: `${at.x}px`, top: `${at.y}px` });
    }
    field?.focusEnd();
    if (at) void jump(at);
    board.addEventListener("pointerdown", pressed);
    board.addEventListener("click", clicked);
    return () => {
      board.removeEventListener("pointerdown", pressed);
      board.removeEventListener("click", clicked);
    };
  });

  /** How far from a line a click still counts as on it, and how far the pointer may move in a click, in
   * pixels. */
  const REACH = 6;
  const CLICK = 3;

  let press: Point = { x: 0, y: 0 };

  function pressed(e: PointerEvent): void {
    press = { x: e.clientX, y: e.clientY };
  }

  function clicked(e: MouseEvent): void {
    if (e.shiftKey || e.ctrlKey || e.metaKey || Math.hypot(e.clientX - press.x, e.clientY - press.y) >= CLICK) return;
    const corner = board.getBoundingClientRect();
    void jump({ x: e.clientX - corner.left, y: e.clientY - corner.top });
  }

  /** The last click whose place in the source is still looked for, until a key or a press in the editor. */
  let latest: Point | null = null;

  /** Puts the cursor where the source describes the part of the drawing at `p`, from the board's corner.
   * Not when the text or what is selected in it changed meanwhile: a menu of the browser, an input method
   * and dictation do that without a key or a press, and the next text would land in the wrong place. */
  async function jump(p: Point): Promise<void> {
    const now = engine.drawingOf(id);
    if (!now) return;
    const { box, drawing } = now;
    const scale = box.w / drawing.width;
    const part = partAt(drawing.svg, { x: (p.x - box.x) / scale, y: (p.y - box.y) / scale }, REACH / scale);
    if (part === null) return;
    latest = p;
    const asked = text;
    const selected = field?.selected();
    // Without the language package there are no colours either.
    const place = await import("./sourceColors").then(({ placeOf }) => placeOf(asked.replace(/\r\n?/g, "\n"), part)).catch(() => null);
    if (place !== null && latest === p && text === asked && field?.selected() === selected) field?.placeCursor(place);
  }

  function discard(): void {
    if (editing) text = editing.discard();
    field?.focusEnd();
  }

  const close = () => editing?.end();
  onDestroy(close);

  // Something else was selected, such as by a click beside the diagram, or another tool picked.
  $effect(() => {
    if (es.diagram?.id !== id || es.selection.locked || es.tool !== tool) close();
  });

  // Someone else in the room changed the source, with nothing typed here that would replace it.
  $effect(() => {
    const now = es.diagram?.id === id ? es.diagram.source : shown;
    if (now === shown) return;
    shown = now;
    if (!editing?.waiting) text = now;
  });

  function onKey(e: KeyboardEvent): void {
    latest = null;
    if (e.key !== "Escape" || e.isComposing) return;
    e.preventDefault();
    close();
  }

  export function focus(): void {
    field?.focus();
  }

  /** A click on the diagram or on a button takes the focus; it comes back, so that the next keys are
   * not the board's. */
  function refocus(): void {
    const now = document.activeElement;
    if (now === document.body || (now instanceof HTMLButtonElement && !now.closest("dialog"))) field?.focus();
  }

  // Moving by the title bar: the panel leaves its centred place for a fixed one.
  let drag: { dx: number; dy: number; pointerId: number } | null = null;

  function startDrag(e: PointerEvent): void {
    if (!dialog || e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    const rect = dialog.getBoundingClientRect();
    Object.assign(dialog.style, { margin: "0", left: `${rect.left}px`, top: `${rect.top}px` });
    drag = { dx: e.clientX - rect.left, dy: e.clientY - rect.top, pointerId: e.pointerId };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    e.preventDefault();
  }

  function moveDrag(e: PointerEvent): void {
    if (!dialog || !drag || e.pointerId !== drag.pointerId) return;
    const left = Math.min(Math.max(0, e.clientX - drag.dx), window.innerWidth - 80);
    const top = Math.min(Math.max(0, e.clientY - drag.dy), window.innerHeight - 40);
    Object.assign(dialog.style, { left: `${left}px`, top: `${top}px` });
  }

  function endDrag(): void {
    drag = null;
  }
</script>

<svelte:window onclick={refocus} />

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog class="source-editor" open bind:this={dialog} aria-labelledby="source-editor-title" onkeydown={onKey} onpointerdown={() => (latest = null)}>
  <!-- The title bar moves the panel by pointer only; the keyboard needs no moving. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <header onpointerdown={startDrag} onpointermove={moveDrag} onpointerup={endDrag} onpointercancel={endDrag}>
    <h2 id="source-editor-title">Mermaid source</h2>
    <div class="buttons">
      <button type="button" onclick={() => field?.suggest()} {@attach tooltip(() => ({ label: "Suggest", key: KEYS.suggest, detail: "What can stand at the cursor" }))}>Suggest</button>
      <button type="button" onclick={close}>Close</button>
    </div>
  </header>
  <SourceField bind:this={field} bind:value={text} {error} oninput={() => editing?.input(text)} />
  {#if long}
    <TooLong message={long} ondiscard={discard} />
  {:else if error}
    <pre class="error" role="status">{error}</pre>
  {/if}
</dialog>

<style>
  .source-editor {
    position: fixed;
    inset: 0;
    /* Below the menus that open over the board. */
    z-index: 4;
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 560px;
    height: 420px;
    min-width: 280px;
    min-height: 200px;
    max-width: calc(100vw - 16px);
    max-height: calc(100vh - 16px);
    margin: auto;
    box-sizing: border-box;
    padding: 0 16px 16px;
    border: 1px solid var(--ui-line);
    border-radius: 8px;
    box-shadow: var(--ui-shadow);
    font-size: 14px;
    resize: both;
    overflow: hidden;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 0 4px;
    cursor: move;
    user-select: none;
    touch-action: none;
  }

  h2 {
    margin: 0;
    font-size: 16px;
  }

  .buttons {
    display: flex;
    gap: 8px;
  }

  header button {
    padding: 6px 14px;
    border: 1px solid var(--ui-edge-strong);
    border-radius: 6px;
    background: var(--ui-surface);
    font: inherit;
    cursor: pointer;
  }

  .error {
    flex: none;
    margin: 0;
    max-height: 30%;
    overflow: auto;
    color: var(--ui-error);
    font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    white-space: pre-wrap;
  }
</style>
