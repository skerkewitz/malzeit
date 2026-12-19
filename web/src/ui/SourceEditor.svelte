<script lang="ts">
  // The source editor (mermaid-diagrams spec, "Source editor"): a modal dialog, so the browser
  // dims the page, keeps it from reacting and shows only one; moved by its title bar, resized
  // at its corner. The whole edit, from opening to closing, is one step in the history. It
  // opens beside the diagram when there is room, so that the diagram stays in sight.
  import { onMount } from "svelte";
  import type { Area, Engine } from "../engine";
  import { popoverPlace } from "./placement";
  import { editSource, type SourceEditing } from "./sourceEditing";

  let {
    engine,
    id,
    error,
    near = null,
    onclose,
  }: {
    engine: Engine;
    id: string;
    error: string | null;
    /** The diagram on screen, in pixels from the window's top left corner, to open beside. */
    near?: Area | null;
    onclose: () => void;
  } = $props();

  let dialog: HTMLDialogElement | undefined = $state();
  let area: HTMLTextAreaElement | undefined = $state();
  let text = $state("");
  let editing: SourceEditing | null = null;

  onMount(() => {
    const diagram = engine.getObjects().find((o) => o.id === id);
    text = diagram?.type === "mermaid" ? diagram.source : "";
    editing = editSource(engine, id);
    dialog?.showModal();
    if (dialog && near) {
      const rect = dialog.getBoundingClientRect();
      const room = { w: window.innerWidth, h: window.innerHeight };
      const at = popoverPlace(near, { w: rect.width, h: rect.height }, room, { top: 8, bottom: 8 }, near.y + near.h);
      // Only beside: the middle of the window when it would cover the diagram.
      const covers = at.x < near.x + near.w && at.x + rect.width > near.x && at.y < near.y + near.h && at.y + rect.height > near.y;
      if (!covers) Object.assign(dialog.style, { margin: "0", left: `${at.x}px`, top: `${at.y}px` });
    }
    area?.focus();
    area?.setSelectionRange(text.length, text.length);
  });

  function close(): void {
    editing?.end(text);
    editing = null;
    dialog?.close();
    onclose();
  }

  // Moving by the title bar: the dialog leaves its centred place for a fixed one.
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

<dialog bind:this={dialog} aria-labelledby="source-title" oncancel={(e) => { e.preventDefault(); close(); }}>
  <!-- The title bar moves the dialog by pointer only; the keyboard needs no moving. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <header onpointerdown={startDrag} onpointermove={moveDrag} onpointerup={endDrag} onpointercancel={endDrag}>
    <h2 id="source-title">Mermaid source</h2>
    <button type="button" onclick={close}>Close</button>
  </header>
  <textarea bind:this={area} aria-label="Mermaid source" spellcheck="false" bind:value={text} oninput={() => editing?.input(text)}></textarea>
  {#if error}
    <pre class="error" role="status">{error}</pre>
  {/if}
</dialog>

<style>
  dialog {
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 560px;
    height: 420px;
    min-width: 280px;
    min-height: 200px;
    max-width: calc(100vw - 16px);
    max-height: calc(100vh - 16px);
    box-sizing: border-box;
    padding: 0 16px 16px;
    border: 1px solid var(--ui-line);
    border-radius: 8px;
    box-shadow: var(--ui-shadow);
    font-size: 14px;
    resize: both;
    overflow: hidden;
  }

  dialog:not([open]) {
    display: none;
  }

  dialog::backdrop {
    background: var(--ui-backdrop);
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

  header button {
    padding: 6px 14px;
    border: 1px solid var(--ui-edge-strong);
    border-radius: 6px;
    background: var(--ui-surface);
    font: inherit;
    cursor: pointer;
  }

  textarea {
    flex: 1;
    min-height: 0;
    padding: 8px;
    border: 1px solid var(--ui-edge-strong);
    border-radius: 6px;
    font: 13px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    resize: none;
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
