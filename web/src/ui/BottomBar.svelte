<script module lang="ts">
  /** Where the bar begins, right of the button for Zen Mode (ZenButton.svelte), and the width of a board in which its buttons
   * are narrower. */
  export const BOTTOM_LEFT = 54;
  export const TIGHT = 420;
</script>

<script lang="ts">
  // The bottom left of the board, beside the button for Zen Mode: zoom out, the zoom that goes back to 100% on a click, zoom in
  // (navigation spec), the whole board, the selection and the overview map, undo and redo beside it (undo-history spec), the board's grid with its
  // size, and the switch for snapping to objects (layout spec).
  import type { Grid } from "../engine";
  import Button from "./Button.svelte";
  import ChoiceMenu from "./ChoiceMenu.svelte";
  import { GRID_SIZES } from "./gridSizes";
  import Icon from "./Icon.svelte";
  import { KEYS, keyLabel } from "./keys";
  import ZoomGroup from "./ZoomGroup.svelte";

  let {
    zoom,
    onreset,
    onstep,
    onall,
    onselection,
    selected,
    overview,
    onoverview,
    tight,
    width = $bindable(0),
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
    /** Shows the whole board, and the selection. */
    onall: () => void;
    onselection: () => void;
    /** Whether anything is selected. */
    selected: boolean;
    /** Whether the overview map is on, and "no room" while it is on and cannot show. */
    overview: "on" | "off" | "no room";
    onoverview: () => void;
    /** Whether the board is so narrow that the buttons are narrower. */
    tight: boolean;
    width?: number;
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

<div class={["corner", { tight }]} style:left="{BOTTOM_LEFT}px" bind:offsetWidth={width}>
  <ZoomGroup {zoom} {onreset} {onstep}>
    <Button class="ui-icon-btn" tip={{ label: "Show the whole board", key: KEYS.showAll }} icon="showAll" onclick={onall} />
    <Button class="ui-icon-btn" tip={{ label: "Show the selection", key: KEYS.showSelection, detail: selected ? undefined : "Nothing is selected" }} icon="showSelection" disabled={!selected} onclick={onselection} />
    <Button
      class="ui-icon-btn"
      tip={{ label: "Overview map", key: KEYS.overview, detail: { on: "On", off: "Off", "no room": "On; no room for it in this window" }[overview] }}
      icon="overview"
      aria-pressed={overview !== "off"}
      onclick={onoverview}
    />
  </ZoomGroup>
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
      tip={{ label: "Snap to objects", detail: snapToObjects ? `On; hold ${keyLabel("Ctrl")} to place freely` : "Off" }}
      icon="snap"
      aria-pressed={snapToObjects}
      onclick={() => onsnaptoobjects(!snapToObjects)}
    />
  </div>
</div>

<style>
  .corner {
    position: absolute;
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

  .tight {
    gap: 4px;
  }

  .tight :global(.ui-icon-btn:not(.size)) {
    width: 20px;
  }

  .tight :global(.value) {
    min-width: 40px;
    padding: 0;
  }

  .corner :global(.ui-icon-btn[aria-pressed="true"]) {
    background: var(--ui-accent-soft);
    color: var(--ui-accent);
  }
</style>
