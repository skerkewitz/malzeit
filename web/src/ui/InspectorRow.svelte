<script lang="ts">
  // One row of the inspector (inspector spec, "One row for each property"): a button over the whole width with the name and the present
  // value, which opens the choices beside the panel. Which row is open is known where all rows are.
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import InspectorPopup from "./InspectorPopup.svelte";
  import type { InspectorRow } from "./inspectorRows";
  import { keepFocus, ownKeys } from "./keepFocus";
  import { tooltip } from "./tooltip.svelte";

  let {
    row,
    wide,
    open,
    onopen,
    children,
  }: {
    row: Omit<InspectorRow, "id">;
    /** Draws the value over the whole width, without the name before it. */
    wide?: Snippet;
    open: boolean;
    onopen: (open: boolean) => void;
    /** What the popup holds. */
    children: Snippet;
  } = $props();

  let button: HTMLElement | undefined = $state();
  let keyboard = $state(false);
  let says = $derived(row.says ?? row.value);

  /** Whether the name or the value is cut off now. */
  function cut(): boolean {
    return !!button && [...button.children].some((el) => el.scrollWidth > el.clientWidth && el.clientWidth > 0 && getComputedStyle(el).textOverflow === "ellipsis");
  }

  function toggle(e: MouseEvent): void {
    // A key gives a click without a place.
    keyboard = e.detail === 0;
    onopen(!open);
  }

  const STYLES = { solid: undefined, dashed: "6 3", dotted: "0.1 5" } as const;
</script>

<button
  type="button"
  class="row"
  data-popup-row
  aria-haspopup="dialog"
  aria-expanded={open}
  aria-label="{row.name}: {says}"
  bind:this={button}
  {@attach tooltip(() => (cut() || says !== row.value ? { label: row.name, detail: says } : undefined))}
  onmousedown={keepFocus}
  onkeydown={ownKeys}
  onclick={toggle}
>
  {#if wide}
    {@render wide()}
  {:else}
    <span class="name">{row.name}</span>
    {#if row.dots}
      <span class="dots">{#each row.dots as dot, i (i)}<span class={["dot", { none: dot === "none" }]} style:background={dot === "none" ? undefined : dot}></span>{/each}</span>
    {/if}
    {#if row.icon}<Icon name={row.icon} size={15} />{/if}
    {#if row.line}
      <svg viewBox="0 0 26 10" width="26" height="10" aria-hidden="true"><line x1="1" y1="5" x2="25" y2="5" stroke-width={Math.max(1, Math.min(5, row.line.width))} stroke-dasharray={STYLES[row.line.dash]} stroke-linecap={row.line.dash === "dotted" ? "round" : "butt"} /></svg>
    {/if}
    <span class={["value", { off: row.value === "None" }]}>{row.value}</span>
  {/if}
  <span class="ahead"><Icon name="chevronDown" size={12} /></span>
</button>
{#if open && button}
  <InspectorPopup name={row.name} anchor={button} {keyboard} onclose={() => onopen(false)}>{@render children()}</InspectorPopup>
{/if}

<style>
  .row {
    display: flex;
    align-items: center;
    gap: 7px;
    box-sizing: border-box;
    width: calc(100% - 12px);
    min-height: 28px;
    margin: 0 6px;
    padding: 0 4px 0 6px;
    border: 0;
    border-radius: var(--ui-radius);
    background: none;
    color: var(--ui-text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .row:hover {
    background: var(--ui-hover);
  }

  .row[aria-expanded="true"] {
    background: var(--ui-accent-soft);
  }

  .row:focus-visible {
    outline: 2px solid var(--ui-accent);
    outline-offset: -2px;
  }

  .name {
    flex: none;
    width: 52px;
    color: var(--ui-text-2);
    line-height: 1.2;
  }

  .value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .value.off {
    color: var(--ui-text-2);
  }

  .dots {
    display: flex;
    flex: none;
    gap: 3px;
  }

  .dot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    box-shadow: var(--ui-edge);
  }

  .dot.none {
    background: linear-gradient(to top right, transparent calc(50% - 1px), var(--ui-error) calc(50% - 1px), var(--ui-error) calc(50% + 1px), transparent calc(50% + 1px)), #fff;
  }

  line {
    stroke: currentColor;
  }

  .row :global(svg) {
    flex: none;
  }

  .ahead {
    display: flex;
    margin-left: auto;
    color: var(--ui-text-3);
    transform: rotate(-90deg);
  }

  .row[aria-expanded="true"] .ahead {
    color: var(--ui-accent);
  }
</style>
