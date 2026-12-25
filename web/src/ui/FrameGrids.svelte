<script lang="ts" module>
  /** Gives each list its own ids, for the labels of its fields. */
  let instances = 0;
</script>

<script lang="ts">
  // The layout grids of a frame, to add, change, hide and remove (frames spec, quick-bar spec
  // "Grids popover", inspector spec "Frame details"). Used by the Grids popover and the
  // inspector; each change gives the frame its whole new list, one step in the history. It belongs to
  // one frame for as long as it stands, as FrameFields.svelte does.
  import { untrack } from "svelte";
  import { MAX_BANDS, MAX_GRIDS, MAX_LENGTH, newGrid, GRID_STEPS, opacityOf, opaque, withKind, withOpacity, type Engine, type GridAlign, type GridKind, type LayoutGrid } from "../engine";
  import Button from "./Button.svelte";
  import ColorChoice from "./ColorChoice.svelte";
  import { lineColors } from "./styleLists";
  import { followDrawn } from "./placement";
  import { numberField } from "./typedField";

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

  // What was typed goes to the frame it was typed for, also when `frame` is gone by then.
  const id = untrack(() => frame.id);
  const gridsNow = (): readonly LayoutGrid[] => engine.describe([id]).frame?.grids ?? [];

  /** The grids as they show, also while somebody scales the frame. Only the numbers show these: a change starts from the
   * board's own. */
  function gridsDrawn(): readonly LayoutGrid[] {
    const [o] = engine.drawnObjects([id]);
    return o?.type === "frame" ? (o.grids ?? []) : [];
  }
  let drawn = $state.raw(gridsDrawn());
  $effect(() =>
    untrack(() =>
      followDrawn(engine, () => {
        const next = gridsDrawn();
        if (JSON.stringify(next) !== JSON.stringify(drawn)) drawn = next;
      }),
    ),
  );

  function setGrids(grids: LayoutGrid[]): void {
    engine.setFrame([id], { grids });
  }

  function change(i: number, next: LayoutGrid): void {
    setGrids(gridsNow().map((g, j) => (j === i ? next : g)));
  }

  /** `grid` in `color`; how much that lets through is the grid's own opacity, in whole percent. */
  const coloured = (grid: LayoutGrid, color: string): LayoutGrid => ({ ...grid, color: opaque(color), opacity: Math.round(opacityOf(color) * 100) / 100 });

  /** Shows grid `i` as `next` makes it; null ends that. */
  function show(i: number, next: ((grid: LayoutGrid) => LayoutGrid) | null): void {
    engine.previewFrame([id], next && ((grids) => ({ grids: grids.map((g, j) => (j === i ? next(g) : g)) })));
  }

  function preview(i: number, color: string | null): void {
    show(i, color === null ? null : (grid) => coloured(grid, color));
  }

  function toggle(i: number): void {
    const { hidden, ...rest } = frame.grids[i];
    change(i, hidden ? rest : { ...rest, hidden: true });
  }

  /** `typed` as a whole number between `min` and `max`. */
  const whole = (typed: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(typed)));

  type NumberKey = "count" | "gutter" | "margin" | "size" | "offset";

  function numberOf(i: number, key: NumberKey): string {
    // `drawn` says when to look again; a number just taken is not in it yet.
    void drawn;
    const grid = gridsDrawn()[i];
    return grid && grid.kind !== "squares" ? String(grid[key]) : "";
  }

  function setNumber(i: number, key: NumberKey, typed: number): void {
    const grid = gridsNow()[i];
    if (grid && grid.kind !== "squares") change(i, withNumber(grid, key, typed));
  }

  function withNumber(grid: LayoutGrid, key: NumberKey, typed: number): LayoutGrid {
    const [min, max] = key === "count" ? [1, MAX_BANDS] : [key === "size" ? 1 : 0, MAX_LENGTH];
    return grid.kind === "squares" ? grid : { ...grid, [key]: whole(typed, min, max) };
  }

  const stepOf = (grid: LayoutGrid | undefined): number | null => (grid?.kind === "squares" ? grid.step : null);

  const percentOf = (grid: LayoutGrid | undefined): string => (grid ? String(Math.round(grid.opacity * 100)) : "");

  function setOpacity(i: number, typed: number): void {
    const grid = gridsNow()[i];
    const next = grid && withPercent(grid, typed);
    if (next && next !== grid) change(i, next);
  }

  function withPercent(grid: LayoutGrid, typed: number): LayoutGrid {
    const percent = whole(typed, 0, 100);
    // An opacity between two percents stays when its own is typed.
    return String(percent) === percentOf(grid) ? grid : { ...grid, opacity: percent / 100 };
  }
</script>

{#snippet number(i: number, key: NumberKey, label: string)}
  <div class="ui-row">
    <label class="ui-key" for="{uid}-{i}-{key}">{label}</label>
    <input id="{uid}-{i}-{key}" class="ui-field" type="number" inputmode="numeric" {@attach numberField({ shown: () => numberOf(i, key), take: (typed) => setNumber(i, key, typed), preview: (typed) => show(i, typed === null ? null : (grid) => withNumber(grid, key, typed)) })} />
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
        <Button
          class="ui-icon-btn ui-small"
          tip={{ label: grid.hidden ? "Show grid" : "Hide grid" }}
          icon={grid.hidden ? "eyeOff" : "eye"}
          iconSize={15}
          aria-pressed={!!grid.hidden}
          onclick={() => toggle(i)}
        />
        <Button class="ui-icon-btn ui-small" tip={{ label: "Remove grid" }} icon="minus" iconSize={15} onclick={() => setGrids(frame.grids.filter((_, j) => j !== i))} />
      </div>
      <div class="look">
        <ColorChoice label="Grid colour" more="More grid colours" opacityApart items={lineColors()} value={withOpacity(grid.color, grid.opacity)} onpick={(color) => change(i, coloured(grid, color))} onpreview={(color) => preview(i, color)} />
        <input class="ui-field opacity" type="number" inputmode="numeric" aria-label="Opacity" {@attach numberField({ shown: () => (void drawn, percentOf(gridsDrawn()[i])), take: (typed) => setOpacity(i, typed), preview: (typed) => show(i, typed === null ? null : (grid) => withPercent(grid, typed)) })} /><span class="unit">%</span>
      </div>
      {#if grid.kind === "squares"}
        {const step = $derived(stepOf(drawn[i]) ?? grid.step)}
        <div class="ui-row">
          <label class="ui-key" for="{uid}-{i}-step">Size</label>
          <select id="{uid}-{i}-step" class="ui-field" value={String(step)} onchange={(e) => change(i, { ...grid, step: Number(e.currentTarget.value) })}>
            {#if !(GRID_STEPS as readonly number[]).includes(step)}<option value={String(step)}>{step}</option>{/if}
            {#each GRID_STEPS as usual, n (usual)}
              <option value={String(usual)}>{SIZE_NAMES[n]} ({usual})</option>
            {/each}
          </select>
        </div>
      {:else}
        {@render number(i, "count", "Count")}
        <div class="ui-row">
          <label class="ui-key" for="{uid}-{i}-align">Type</label>
          <select id="{uid}-{i}-align" class="ui-field" value={grid.align} onchange={(e) => change(i, { ...grid, align: e.currentTarget.value as GridAlign })}>
            {#each Object.entries(ALIGN_NAMES[grid.kind]) as [value, name] (value)}
              <option {value}>{name}</option>
            {/each}
          </select>
        </div>
        {#if grid.align !== "stretch"}{@render number(i, "size", grid.kind === "columns" ? "Width" : "Height")}{/if}
        {@render number(i, "gutter", "Gutter")}
        {#if grid.align === "stretch"}{@render number(i, "margin", "Margin")}{/if}
        {#if grid.align === "start" || grid.align === "end"}{@render number(i, "offset", "Offset")}{/if}
      {/if}
    </div>
  {/each}
  {#if frame.grids.length < MAX_GRIDS}
    <Button class="ui-button" icon="plus" iconSize={14} text="Add grid" onclick={() => setGrids([...frame.grids, newGrid()])} />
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
