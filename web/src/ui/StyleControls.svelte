<script lang="ts">
  // The colours and widths of a StyleChoice, for the quick bar (in one row) and the inspector
  // (a row each, with a label). Line colours come with the widths; note colours come alone.
  import { COLORS, NOTE_COLORS, WIDTHS } from "../engine";
  import type { StyleChoice } from "./styleChoice";

  let {
    choice,
    layout,
    widthLabel = "Width",
    oncolor,
    onwidth,
  }: {
    choice: StyleChoice;
    layout: "bar" | "panel";
    widthLabel?: string;
    oncolor: (value: string) => void;
    onwidth: (value: number) => void;
  } = $props();

  let colors = $derived(choice.kind === "note" ? NOTE_COLORS : COLORS);

  // Keeps the focus where it is, so a click on a swatch does not end the text being written
  // through a lost focus.
  const keepFocus = (e: MouseEvent) => e.preventDefault();
</script>

{#snippet swatches()}
  <div class="ui-swatches">
    {#each colors as c (c.value)}
      <button
        type="button"
        class="ui-swatch"
        title={c.name}
        aria-label={c.name}
        aria-pressed={choice.color === c.value}
        onmousedown={keepFocus}
        onclick={() => oncolor(c.value)}
      >
        <span style:background={c.value}></span>
      </button>
    {/each}
  </div>
{/snippet}

{#snippet widths()}
  <div class="ui-segments" role="group" aria-label="Width">
    {#each WIDTHS as w (w.value)}
      <button
        type="button"
        title={w.name}
        aria-label={w.name}
        aria-pressed={choice.width === w.value}
        onmousedown={keepFocus}
        onclick={() => onwidth(w.value)}
      >
        <span class="ui-stroke" style:height="{Math.max(1, w.value * 0.75)}px"></span>
      </button>
    {/each}
  </div>
{/snippet}

{#if choice.kind && layout === "bar"}
  {@render swatches()}
  {#if choice.kind === "line"}
    <span class="ui-divider"></span>
    {@render widths()}
  {/if}
{:else if choice.kind}
  <div class="ui-row">
    <span class="ui-key">{choice.kind === "note" ? "Fill" : "Colour"}</span>
    {@render swatches()}
  </div>
  {#if choice.kind === "line"}
    <div class="ui-row">
      <span class="ui-key">{widthLabel}</span>
      {@render widths()}
    </div>
  {/if}
{/if}
