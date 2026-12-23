<script lang="ts">
  // The bottom left of the board: zoom out, the zoom that goes back to 100% on a click, zoom in
  // (navigation spec), undo and redo beside it (undo-history spec), the board's grid with its
  // size, and the switch for snapping to objects (layout spec).
  import type { Grid } from "../engine";
  import Button from "./Button.svelte";
  import ChoiceMenu from "./ChoiceMenu.svelte";
  import { GRID_SIZES } from "./gridSizes";
  import Icon from "./Icon.svelte";
  import { KEYS, keyLabel } from "./keys";

  let {
    zoom,
    onreset,
    onstep,
    canUndo,
    canRedo,
    inRoom,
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
    /** In a room undo and redo leave alone what the others did, and say so. */
    inRoom: boolean;
    onundo: () => void;
    onredo: () => void;
    grid: Grid;
    ongrid: (changes: Partial<Grid>) => void;
    snapToObjects: boolean;
    onsnaptoobjects: (on: boolean) => void;
  } = $props();

  let whose = $derived(inRoom ? "Only what you changed yourself" : undefined);
</script>

<div class="corner">
  <div class="group ui-panel zoom" role="group" aria-label="Zoom">
    <Button class="ui-icon-btn" tip={{ label: "Zoom out" }} icon="minus" iconSize={14} onclick={() => onstep(-1)} />
    <Button class="value" tip={{ label: "Reset to 100%" }} text="{Math.round(zoom * 100)}%" onclick={onreset} />
    <Button class="ui-icon-btn" tip={{ label: "Zoom in" }} icon="plus" iconSize={14} onclick={() => onstep(1)} />
  </div>
  <div class="group ui-panel" role="group" aria-label="History">
    <Button class="ui-icon-btn" tip={{ label: "Undo", key: KEYS.undo, detail: whose }} icon="undo" disabled={!canUndo} onclick={onundo} />
    <Button class="ui-icon-btn" tip={{ label: "Redo", key: KEYS.redo, detail: whose }} icon="redo" disabled={!canRedo} onclick={onredo} />
  </div>
  <div class="group ui-panel" role="group" aria-label="Snapping">
    <Button
      class="ui-icon-btn"
      tip={{ label: "Grid", key: KEYS.grid, detail: grid.on ? "On, for everyone on this board" : "Off" }}
      icon="grid"
      aria-pressed={grid.on}
      onclick={() => ongrid({ on: !grid.on })}
    />
    <ChoiceMenu
      label="Grid size"
      tip={{ label: "Grid size", detail: `${grid.step} units, for everyone on this board` }}
      items={GRID_SIZES}
      selected={grid.step}
      onpick={(step) => ongrid({ on: true, step })}
      triggerClass="ui-icon-btn size"
      above
    >
      {#snippet trigger()}<Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    <Button
      class="ui-icon-btn"
      tip={{ label: "Snap to objects", detail: snapToObjects ? `On; hold ${keyLabel("Ctrl+").replace("+", "")} to place freely` : "Off" }}
      icon="snap"
      aria-pressed={snapToObjects}
      onclick={() => onsnaptoobjects(!snapToObjects)}
    />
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

  .zoom :global(.ui-icon-btn) {
    color: var(--ui-text-2);
  }

  .group :global(.ui-icon-btn[aria-pressed="true"]) {
    background: var(--ui-accent-soft);
    color: var(--ui-accent);
  }

  .zoom :global(.value) {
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

  .zoom :global(.value:hover) {
    background: var(--ui-hover);
  }
</style>
