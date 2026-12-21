<script lang="ts" module>
  /** Gives each list its own ids, for the labels of its fields. */
  let instances = 0;
</script>

<script lang="ts">
  // The layout grids of a frame, to add, change, hide and remove (frames spec, quick-bar spec
  // "Grids popover", inspector spec "Frame details"). Used by the Grids popover and the
  // inspector; each change gives the frame its whole new list, one step in the history.
  import { COLORS, MAX_BANDS, MAX_GRIDS, MAX_LENGTH, newGrid, GRID_STEPS, withKind, type Engine, type GridAlign, type GridKind, type LayoutGrid } from "../engine";
  import Icon from "./Icon.svelte";
  import { tooltip } from "./tooltip";

  let { engine, frame }: { engine: Engine; frame: { id: string; grids: readonly LayoutGrid[] } } = $props();

  const uid = `grids-${++instances}`;
  const KINDS: { value: GridKind; name: string }[] = [
    { value: "squares", name: "Squares" },
    { value: "columns", name: "Columns" },
    { value: "rows", name: "Rows" },
  ];
  const SIZE_NAMES = ["Small", "Medium", "Large"];
  const ALIGN_NAMES: Record<"columns" | "rows", Record<GridAlign, string>> = {
    columns: { stretch: "Stretch", start: "Left", center: "Center", end: "Right" },
    rows: { stretch: "Stretch", start: "Top", center: "Center", end: "Bottom" },
  };

  function setGrids(grids: LayoutGrid[]): void {
    engine.setFrame([frame.id], { grids });
  }

  function change(i: number, next: LayoutGrid): void {
    setGrids(frame.grids.map((g, j) => (j === i ? next : g)));
  }

  function toggle(i: number): void {
    const { hidden, ...rest } = frame.grids[i];
    change(i, hidden ? rest : { ...rest, hidden: true });
  }

  /**
   * A number typed into `field`, as a whole number when `whole`, kept between `min` and `max`;
   * a field left empty or not a number shows `current` again and changes nothing.
   */
  function numberIn(field: HTMLInputElement, current: number, min: number, max: number, whole = true): number | null {
    const typed = Number(field.value);
    if (field.value.trim() === "" || !Number.isFinite(typed)) {
      field.value = String(current);
      return null;
    }
    const value = Math.min(max, Math.max(min, whole ? Math.round(typed) : typed));
    field.value = String(value);
    return value === current ? null : value;
  }

  function setNumber(i: number, key: "count" | "gutter" | "margin" | "size" | "offset", field: HTMLInputElement): void {
    const grid = frame.grids[i];
    if (grid.kind === "squares") return;
    const [min, max] = key === "count" ? [1, MAX_BANDS] : [key === "size" ? 1 : 0, MAX_LENGTH];
    const value = numberIn(field, grid[key], min, max);
    if (value !== null) change(i, { ...grid, [key]: value });
  }

  function setOpacity(i: number, field: HTMLInputElement): void {
    const grid = frame.grids[i];
    const value = numberIn(field, Math.round(grid.opacity * 100), 0, 100);
    if (value !== null) change(i, { ...grid, opacity: value / 100 });
  }

  // Keeps the focus where it is, as the quick bar's buttons do.
  const keepFocus = (e: MouseEvent) => e.preventDefault();
</script>

{#snippet number(i: number, key: "count" | "gutter" | "margin" | "size" | "offset", label: string, value: number)}
  <div class="ui-row">
    <label class="ui-key" for="{uid}-{i}-{key}">{label}</label>
    <input id="{uid}-{i}-{key}" class="ui-field" type="number" inputmode="numeric" {value} onchange={(e) => setNumber(i, key, e.currentTarget)} />
  </div>
{/snippet}

<div class="grids">
  {#each frame.grids as grid, i (i)}
    <div class="grid" role="group" aria-label="Grid {i + 1}">
      <div class="head">
        <select class="ui-field" aria-label="Kind" value={grid.kind} onchange={(e) => change(i, withKind(grid, e.currentTarget.value as GridKind))}>
          {#each KINDS as k (k.value)}
            <option value={k.value}>{k.name}</option>
          {/each}
        </select>
        <button
          type="button"
          class="ui-icon-btn ui-small"
          use:tooltip={{ label: grid.hidden ? "Show grid" : "Hide grid" }}
          aria-label={grid.hidden ? "Show grid" : "Hide grid"}
          aria-pressed={!!grid.hidden}
          onmousedown={keepFocus}
          onclick={() => toggle(i)}
        >
          <Icon name={grid.hidden ? "eyeOff" : "eye"} size={15} />
        </button>
        <button type="button" class="ui-icon-btn ui-small" use:tooltip={{ label: "Remove grid" }} aria-label="Remove grid" onmousedown={keepFocus} onclick={() => setGrids(frame.grids.filter((_, j) => j !== i))}>
          <Icon name="minus" size={15} />
        </button>
      </div>
      <div class="look">
        <div class="ui-swatches" role="group" aria-label="Grid colour">
          {#each COLORS as c (c.value)}
            <button
              type="button"
              class="ui-swatch"
              use:tooltip={{ label: c.name }}
              aria-label={c.name}
              aria-pressed={grid.color === c.value}
              onmousedown={keepFocus}
              onclick={() => change(i, { ...grid, color: c.value })}
            >
              <span style:background={c.value}></span>
            </button>
          {/each}
        </div>
        <input class="ui-field opacity" type="number" inputmode="numeric" aria-label="Opacity" value={Math.round(grid.opacity * 100)} onchange={(e) => setOpacity(i, e.currentTarget)} /><span class="unit">%</span>
      </div>
      {#if grid.kind === "squares"}
        <div class="ui-row">
          <label class="ui-key" for="{uid}-{i}-step">Size</label>
          <select id="{uid}-{i}-step" class="ui-field" value={String(grid.step)} onchange={(e) => change(i, { ...grid, step: Number(e.currentTarget.value) })}>
            {#if !(GRID_STEPS as readonly number[]).includes(grid.step)}<option value={String(grid.step)}>{grid.step}</option>{/if}
            {#each GRID_STEPS as step, n (step)}
              <option value={String(step)}>{SIZE_NAMES[n]} ({step})</option>
            {/each}
          </select>
        </div>
      {:else}
        {@render number(i, "count", "Count", grid.count)}
        <div class="ui-row">
          <label class="ui-key" for="{uid}-{i}-align">Type</label>
          <select id="{uid}-{i}-align" class="ui-field" value={grid.align} onchange={(e) => change(i, { ...grid, align: e.currentTarget.value as GridAlign })}>
            {#each Object.entries(ALIGN_NAMES[grid.kind]) as [value, name] (value)}
              <option {value}>{name}</option>
            {/each}
          </select>
        </div>
        {#if grid.align !== "stretch"}{@render number(i, "size", grid.kind === "columns" ? "Width" : "Height", grid.size)}{/if}
        {@render number(i, "gutter", "Gutter", grid.gutter)}
        {#if grid.align === "stretch"}{@render number(i, "margin", "Margin", grid.margin)}{/if}
        {#if grid.align === "start" || grid.align === "end"}{@render number(i, "offset", "Offset", grid.offset)}{/if}
      {/if}
    </div>
  {/each}
  {#if frame.grids.length < MAX_GRIDS}
    <button type="button" class="ui-button" onmousedown={keepFocus} onclick={() => setGrids([...frame.grids, newGrid()])}>
      <Icon name="plus" size={14} />Add grid
    </button>
  {/if}
</div>

<style>
  .grids {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .grid {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--ui-line);
  }

  .head,
  .look {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .head select {
    flex: 1;
  }

  .opacity {
    width: 52px;
    margin-left: auto;
  }

  .unit {
    color: var(--ui-text-2);
    font-size: var(--ui-small);
  }
</style>
