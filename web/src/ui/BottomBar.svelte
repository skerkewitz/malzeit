<script lang="ts">
  // The bottom left of the board: zoom out, the zoom that goes back to 100% on a click, zoom in
  // (navigation spec), undo and redo beside it (undo-history spec), the board's grid with its
  // size, and the switch for snapping to objects (layout spec).
  import { GRID_STEPS, type Grid } from "../engine";
  import ChoiceMenu from "./ChoiceMenu.svelte";
  import Icon from "./Icon.svelte";
  import { KEYS, keyLabel } from "./keys";
  import { tooltip } from "./tooltip";

  let {
    zoom,
    onreset,
    onstep,
    canUndo,
    canRedo,
    onundo,
    onredo,
    grid,
    ongrid,
    snapToObjects,
    onsnaptoobjects,
  }: {
    zoom: number;
    onreset: () => void;
    onstep: (direction: 1 | -1) => void;
    canUndo: boolean;
    canRedo: boolean;
    onundo: () => void;
    onredo: () => void;
    grid: Grid;
    ongrid: (changes: Partial<Grid>) => void;
    snapToObjects: boolean;
    onsnaptoobjects: (on: boolean) => void;
  } = $props();

  const SIZE_NAMES = ["Small", "Medium", "Large"];
  const SIZES = GRID_STEPS.map((step, i) => ({ value: String(step), name: SIZE_NAMES[i], key: String(step) }));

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
  <div class="group ui-panel" role="group" aria-label="Snapping">
    <button
      type="button"
      class="ui-icon-btn"
      use:tooltip={{ label: "Grid", key: KEYS.grid, detail: grid.on ? "On, for everyone on this board" : "Off" }}
      aria-label="Grid"
      aria-pressed={grid.on}
      onmousedown={keepFocus}
      onclick={() => ongrid({ on: !grid.on })}
    >
      <Icon name="grid" />
    </button>
    <ChoiceMenu
      label="Grid size"
      tip={{ label: "Grid size", detail: `${grid.step} units, for everyone on this board` }}
      items={SIZES}
      selected={String(grid.step)}
      onpick={(value) => ongrid({ on: true, step: Number(value) })}
      triggerClass="ui-icon-btn size"
      above
    >
      {#snippet trigger()}<Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    <button
      type="button"
      class="ui-icon-btn"
      use:tooltip={{ label: "Snap to objects", detail: snapToObjects ? `On; hold ${keyLabel("Ctrl+").replace("+", "")} to place freely` : "Off" }}
      aria-label="Snap to objects"
      aria-pressed={snapToObjects}
      onmousedown={keepFocus}
      onclick={() => onsnaptoobjects(!snapToObjects)}
    >
      <Icon name="snap" />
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

  .ui-icon-btn[aria-pressed="true"] {
    background: var(--ui-accent-soft);
    color: var(--ui-accent);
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
