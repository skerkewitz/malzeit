<script lang="ts">
  // The tools, live shape recognition, a new diagram, colours, widths, saving, export, sharing,
  // undo and redo (tool-selection, shape-recognition, mermaid-diagrams, drawing-style,
  // board-files, board-export, rooms, undo-history specs).
  import { COLORS, NOTE_COLORS, TOOL_KEYS, WIDTHS, type Engine, type EngineState, type ToolName } from "../engine";

  let {
    engine,
    state,
    onsave,
    onopen,
    onexport,
    ondiagram,
    inRoom,
    onshare,
    onlink,
    onleave,
    recognizing,
    onrecognize,
    height = $bindable(0),
  }: {
    engine: Engine;
    state: EngineState;
    onsave: () => void;
    onopen: () => void;
    onexport: () => void;
    ondiagram: () => void;
    inRoom: boolean;
    onshare: () => void;
    onlink: () => void;
    onleave: () => void;
    recognizing: boolean;
    onrecognize: () => void;
    /** The toolbar's height, which grows when it wraps onto a second row. */
    height?: number;
  } = $props();

  const keyOf = Object.fromEntries(Object.entries(TOOL_KEYS).map(([key, tool]) => [tool, key.toUpperCase()]));

  // Inline icons on a 24 x 24 grid, drawn with the current colour (ADR-6HK9Y204: nothing loaded).
  const tools: { name: ToolName; label: string; icon: string }[] = [
    { name: "select", label: "Select", icon: "M6 3l12 9-5.5 1L16 20l-2.5 1-3.5-7L6 18z" },
    { name: "lasso", label: "Lasso", icon: "M12 5c4.4 0 8 2 8 4.5S16.4 14 12 14 4 12 4 9.5 7.6 5 12 5zM7 13c-1 1.5-.5 3.5 1.5 4S10 19 9 21" },
    { name: "pen", label: "Pen", icon: "M4 19c3-1 4-6 7-9s5-4 7-3-1 4-4 7-6 4-7 7" },
    { name: "line", label: "Line", icon: "M5 19 19 5" },
    { name: "rect", label: "Rectangle", icon: "M4 6h16v12H4z" },
    { name: "ellipse", label: "Ellipse", icon: "M12 6c4.4 0 8 2.7 8 6s-3.6 6-8 6-8-2.7-8-6 3.6-6 8-6z" },
    { name: "arrow", label: "Arrow", icon: "M5 19 19 5M10 5h9v9" },
    { name: "text", label: "Text", icon: "M5 6V4h14v2M12 4v16M9 20h6" },
    { name: "note", label: "Note", icon: "M4 4h16v10l-6 6H4zM20 14h-6v6" },
    { name: "eraser", label: "Eraser", icon: "m15 4 5 5-9 9H7l-3-3zM10 9l5 5M9 20h11" },
  ];

  // The note tool has colours of its own and no widths (sticky-notes spec), and so has a
  // selection of only notes (drawing-style spec).
  let notes = $derived(
    state.tool === "note" || ((state.tool === "select" || state.tool === "lasso") && state.selection.onlyNotes),
  );
  let colors = $derived(notes ? NOTE_COLORS : COLORS);
  let selectedColor = $derived(notes ? state.noteColor : state.color);

  // Keeps the focus where it is, so a click on the toolbar does not end the text being written
  // through a lost focus, and Space does not press the button again.
  const keepFocus = (e: MouseEvent) => e.preventDefault();
</script>

<div class="toolbar" role="toolbar" aria-label="Drawing tools" bind:offsetHeight={height}>
  {#each tools as tool (tool.name)}
    <button
      type="button"
      title="{tool.label} ({keyOf[tool.name]})"
      aria-label={tool.label}
      aria-pressed={state.tool === tool.name}
      onmousedown={keepFocus}
      onclick={() => engine.setTool(tool.name)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={tool.icon} /></svg>
    </button>
    {#if tool.name === "pen"}
      <!-- Not a tool: it switches live shape recognition for the pen (shape-recognition spec). -->
      <button
        type="button"
        class="switch"
        title="Recognise shapes"
        aria-label="Recognise shapes"
        aria-pressed={recognizing}
        onmousedown={keepFocus}
        onclick={onrecognize}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h9v9H3zM16.5 11a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM14 4.5c1.5-1 3-1 4 0s1 2.5 0 3.5" /></svg>
      </button>
    {/if}
  {/each}
  <!-- Not a tool: it adds a diagram and opens its source (mermaid-diagrams spec). -->
  <button type="button" title="Mermaid diagram (M)" aria-label="Mermaid diagram" onmousedown={keepFocus} onclick={ondiagram}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h6v6H3zM15 4h6v6h-6zM15 14h6v6h-6zM9 12h3m0-5v10m0-10h3m-3 10h3" /></svg>
  </button>
  <span class="divider"></span>
  {#each colors as color (color.value)}
    <button
      type="button"
      class="swatch"
      title={color.name}
      aria-label={color.name}
      aria-pressed={selectedColor === color.value}
      onmousedown={keepFocus}
      onclick={() => engine.setColor(color.value)}
    >
      <span style:background={color.value}></span>
    </button>
  {/each}
  <span class="divider"></span>
  {#each WIDTHS as width (width.value)}
    <button
      type="button"
      class="width"
      title={width.name}
      aria-label={width.name}
      aria-pressed={!notes && state.width === width.value}
      disabled={notes}
      onmousedown={keepFocus}
      onclick={() => engine.setWidth(width.value)}
    >
      <span style:width="{width.value + 3}px" style:height="{width.value + 3}px"></span>
    </button>
  {/each}
  <span class="divider"></span>
  <button type="button" title="Open (Ctrl+O)" aria-label="Open" onmousedown={keepFocus} onclick={onopen}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V6h6l2 2h8v11zM4 11h16" /></svg>
  </button>
  <button type="button" title="Save (Ctrl+S)" aria-label="Save" onmousedown={keepFocus} onclick={onsave}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 19h14" /></svg>
  </button>
  <button type="button" title="Export (Ctrl+Shift+E)" aria-label="Export" onmousedown={keepFocus} onclick={onexport}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9h.01" /></svg>
  </button>
  <span class="divider"></span>
  {#if inRoom}
    <button type="button" title="Invite colleagues" aria-label="Room link" onmousedown={keepFocus} onclick={onlink}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>
    </button>
    <button type="button" title="Leave the room" aria-label="Leave" onmousedown={keepFocus} onclick={onleave}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10" /></svg>
    </button>
  {:else}
    <button type="button" title="Share the board" aria-label="Share" onmousedown={keepFocus} onclick={onshare}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 10.7l6.8-3.4M8.6 13.3l6.8 3.4M18 8a2.5 2.5 0 1 0 0-.01M6 14.5a2.5 2.5 0 1 0 0-.01M18 19a2.5 2.5 0 1 0 0-.01" /></svg>
    </button>
  {/if}
  <span class="divider"></span>
  <button type="button" title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!state.canUndo} onmousedown={keepFocus} onclick={() => engine.undo()}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" /></svg>
  </button>
  <button type="button" title="Redo (Ctrl+Y)" aria-label="Redo" disabled={!state.canRedo} onmousedown={keepFocus} onclick={() => engine.redo()}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" /></svg>
  </button>
</div>

<style>
  .toolbar {
    position: absolute;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    /* Never wider than the board: on a narrow board the buttons wrap onto a second row
       instead of running under the inspector. */
    flex-wrap: wrap;
    justify-content: center;
    width: max-content;
    max-width: calc(100% - 24px);
    box-sizing: border-box;
    align-items: center;
    gap: 2px;
    padding: 4px;
    border: 1px solid #ddd;
    border-radius: 8px;
    background: #fff;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
    user-select: none;
  }

  button {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: #333;
    cursor: pointer;
  }

  button:hover:not(:disabled) {
    background: #f1f3f5;
  }

  button[aria-pressed="true"] {
    background: #e7f0fa;
    color: #1971c2;
  }

  button:disabled {
    color: #ccc;
    cursor: default;
  }

  svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .swatch span {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    /* The light note colours need an edge on the white toolbar. */
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.15);
  }

  .swatch[aria-pressed="true"] {
    background: transparent;
    box-shadow: inset 0 0 0 2px #1971c2;
  }

  .width span {
    border-radius: 50%;
    background: #333;
  }

  .width[aria-pressed="true"] span {
    background: #1971c2;
  }

  .width:disabled span {
    background: #ccc;
  }

  .divider {
    width: 1px;
    height: 20px;
    margin: 0 4px;
    background: #ddd;
  }
</style>
