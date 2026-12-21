<script lang="ts">
  // The bottom left of the board: zoom out, the zoom that goes back to 100% on a click, zoom in
  // (navigation spec), and undo and redo beside it (undo-history spec).
  import Icon from "./Icon.svelte";
  import { KEYS } from "./keys";
  import { tooltip } from "./tooltip";

  let {
    zoom,
    onreset,
    onstep,
    canUndo,
    canRedo,
    onundo,
    onredo,
  }: {
    zoom: number;
    onreset: () => void;
    onstep: (direction: 1 | -1) => void;
    canUndo: boolean;
    canRedo: boolean;
    onundo: () => void;
    onredo: () => void;
  } = $props();

  // Keeps the focus where it is, so a click here does not end the text being written.
  const keepFocus = (e: MouseEvent) => e.preventDefault();
</script>

<div class="corner">
  <div class="group ui-panel zoom" role="group" aria-label="Zoom">
    <button type="button" class="ui-icon-btn" use:tooltip={{ label: "Zoom out" }} aria-label="Zoom out" onmousedown={keepFocus} onclick={() => onstep(-1)}>
      <Icon name="minus" size={14} />
    </button>
    <button type="button" class="value" use:tooltip={{ label: "Reset to 100%" }} onmousedown={keepFocus} onclick={onreset}>{Math.round(zoom * 100)}%</button>
    <button type="button" class="ui-icon-btn" use:tooltip={{ label: "Zoom in" }} aria-label="Zoom in" onmousedown={keepFocus} onclick={() => onstep(1)}>
      <Icon name="plus" size={14} />
    </button>
  </div>
  <div class="group ui-panel" role="group" aria-label="History">
    <button type="button" class="ui-icon-btn" use:tooltip={{ label: "Undo", key: KEYS.undo }} aria-label="Undo" disabled={!canUndo} onmousedown={keepFocus} onclick={onundo}>
      <Icon name="undo" />
    </button>
    <button type="button" class="ui-icon-btn" use:tooltip={{ label: "Redo", key: KEYS.redo }} aria-label="Redo" disabled={!canRedo} onmousedown={keepFocus} onclick={onredo}>
      <Icon name="redo" />
    </button>
  </div>
</div>

<style>
  .corner {
    position: absolute;
    left: 12px;
    bottom: 12px;
    display: flex;
    gap: 8px;
  }

  .group {
    display: flex;
    align-items: center;
    gap: 1px;
    padding: 3px;
  }

  .zoom .ui-icon-btn {
    color: var(--ui-text-2);
  }

  .value {
    min-width: 46px;
    height: var(--ui-control);
    padding: 0 4px;
    border: 0;
    border-radius: var(--ui-radius);
    background: transparent;
    color: var(--ui-text);
    font: inherit;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
  }

  .value:hover {
    background: var(--ui-hover);
  }
</style>
