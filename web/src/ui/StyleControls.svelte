<script lang="ts">
  // The colours, widths and shape controls of a StyleChoice, for the quick bar (in one row) and
  // the inspector (a row each, with a label). Line colours come with the widths; note colours
  // come alone. Shapes add their kind, fill and outline style, and on the board their text size
  // and fit; the quick bar shows only the kind and the fill, as menus, when only shapes are
  // selected (quick-bar spec, "Shapes in the quick bar").
  import { COLORS, FILL_COLORS, NOTE_COLORS, OUTLINE_STYLES, SHAPE_KINDS, TEXT_FITS, TEXT_SIZES, WIDTHS, type OutlineStyle, type ShapeKind, type TextFit } from "../engine";
  import ChoiceMenu, { type Choice } from "./ChoiceMenu.svelte";
  import Icon from "./Icon.svelte";
  import type { StyleChoice } from "./styleChoice";

  let {
    choice,
    layout,
    widthLabel = "Width",
    oncolor,
    onwidth,
    onkind = () => {},
    onfill = () => {},
    onoutline = () => {},
    ontextsize = () => {},
    onfit = () => {},
  }: {
    choice: StyleChoice;
    layout: "bar" | "panel";
    widthLabel?: string;
    oncolor: (value: string) => void;
    onwidth: (value: number) => void;
    onkind?: (value: ShapeKind) => void;
    /** A fill colour, or null for none. */
    onfill?: (value: string | null) => void;
    onoutline?: (value: OutlineStyle) => void;
    ontextsize?: (value: number) => void;
    onfit?: (value: TextFit) => void;
  } = $props();

  let colors = $derived(choice.kind === "note" ? NOTE_COLORS : COLORS);
  let shape = $derived(choice.shape);

  const kindChoices: Choice[] = SHAPE_KINDS.map((k) => ({ value: k.kind, name: k.name, icon: k.kind, ...(k.kind === "ellipse" ? { key: "O" } : {}) }));
  const fillChoices: Choice[] = [{ value: "none", name: "No fill", swatch: "none" }, ...FILL_COLORS.map((c) => ({ value: c.value, name: c.name, swatch: c.value }))];

  const pickFill = (value: string) => onfill(value === "none" ? null : value);
  const kindName = (kind: ShapeKind | null) => SHAPE_KINDS.find((k) => k.kind === kind)?.name ?? "Mixed";
  const fillName = (fill: string | null) => (fill === null ? "Mixed" : fillChoices.find((c) => c.value === fill)?.name ?? "Other fill");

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

{#snippet fillSwatch(fill: string | null)}
  <span class="fill" class:none={fill === "none"} class:mixed={fill === null} style:background={fill && fill !== "none" ? fill : undefined}></span>
{/snippet}

{#if choice.kind && layout === "bar"}
  {#if shape && choice.onlyShapes}
    <ChoiceMenu label="Shape" title="Shape: {kindName(shape.kind)}" items={kindChoices} selected={shape.kind} onpick={(v) => onkind(v as ShapeKind)} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}<Icon name={shape?.kind ?? "shapes"} size={16} /><Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    <ChoiceMenu label="Fill" title="Fill: {fillName(shape.fill)}" items={fillChoices} selected={shape.fill} onpick={pickFill} triggerClass="ui-icon-btn ui-small menu-btn">
      {#snippet trigger()}{@render fillSwatch(shape?.fill ?? null)}<Icon name="chevronDown" size={10} />{/snippet}
    </ChoiceMenu>
    <span class="ui-divider"></span>
  {/if}
  {@render swatches()}
  {#if choice.kind === "line"}
    <span class="ui-divider"></span>
    {@render widths()}
  {/if}
{:else if choice.kind}
  {#if shape}
    <div class="ui-row style-row">
      <span class="ui-key">Shape</span>
      <div class="ui-segments" role="group" aria-label="Shape">
        {#each SHAPE_KINDS as k (k.kind)}
          <button type="button" title={k.name} aria-label={k.name} aria-pressed={shape.kind === k.kind} onmousedown={keepFocus} onclick={() => onkind(k.kind)}>
            <Icon name={k.kind} size={15} />
          </button>
        {/each}
      </div>
    </div>
  {/if}
  <div class="ui-row style-row">
    <span class="ui-key">{choice.kind === "note" ? "Fill" : "Colour"}</span>
    {@render swatches()}
  </div>
  {#if choice.kind === "line"}
    <div class="ui-row style-row">
      <span class="ui-key">{widthLabel}</span>
      {@render widths()}
    </div>
  {/if}
  {#if shape}
    <div class="ui-row style-row">
      <span class="ui-key">Outline</span>
      <div class="ui-segments" role="group" aria-label="Outline style">
        {#each OUTLINE_STYLES as o (o.value)}
          <button type="button" title={o.name} aria-label={o.name} aria-pressed={shape.outline === o.value} onmousedown={keepFocus} onclick={() => onoutline(o.value)}>
            <Icon name={o.value} size={16} />
          </button>
        {/each}
      </div>
    </div>
    <div class="ui-row style-row">
      <span class="ui-key">Fill</span>
      <div class="ui-swatches" role="group" aria-label="Fill">
        {#each fillChoices as c (c.value)}
          <button type="button" class="ui-swatch" title={c.name} aria-label={c.name} aria-pressed={shape.fill === c.value} onmousedown={keepFocus} onclick={() => pickFill(c.value)}>
            {@render fillSwatch(c.value)}
          </button>
        {/each}
      </div>
    </div>
    {#if shape.text}
      {@const text = shape.text}
      <div class="ui-row style-row">
        <span class="ui-key">Text size</span>
        <div class="ui-segments" role="group" aria-label="Text size">
          {#each TEXT_SIZES as t (t.value)}
            <button type="button" title={t.name} aria-label="{t.name} text" aria-pressed={text.size === t.value} onmousedown={keepFocus} onclick={() => ontextsize(t.value)}>
              <span class="size" style:font-size="{t.value / 2.4}px">A</span>
            </button>
          {/each}
        </div>
      </div>
      <div class="ui-row style-row">
        <span class="ui-key">Text fit</span>
        <div class="ui-segments" role="group" aria-label="Text fit">
          {#each TEXT_FITS as f (f.value)}
            <button type="button" title={f.name} aria-label={f.name} aria-pressed={text.fit === f.value} onmousedown={keepFocus} onclick={() => onfit(f.value)}>
              <span class="label">{f.name}</span>
            </button>
          {/each}
        </div>
      </div>
    {/if}
  {/if}
{/if}

<style>
  /* The inspector is 240 pixels wide (ADR-6HP8KHFY): the style rows take a narrower label
   * column and slightly narrower buttons than other rows, so that six shapes, seven fills and
   * the three text fits fit beside their labels. */
  .style-row {
    grid-template-columns: 58px 1fr;
  }

  .style-row .ui-swatches {
    gap: 0;
  }

  .style-row .ui-swatch {
    width: 22px;
  }

  .style-row .ui-segments button {
    min-width: 24px;
    padding: 0 2px;
  }

  .fill {
    width: 16px;
    height: 16px;
    border-radius: 4px;
    box-shadow: var(--ui-edge);
  }

  /* No fill: a white swatch crossed out. */
  .fill.none {
    background: linear-gradient(to top right, transparent calc(50% - 1px), var(--ui-error) calc(50% - 1px), var(--ui-error) calc(50% + 1px), transparent calc(50% + 1px)), #fff;
  }

  /* Fills that differ: half white, half grey. */
  .fill.mixed {
    background: linear-gradient(to top right, #fff 50%, var(--ui-line) 50%);
  }

  :global(.menu-btn) {
    display: flex !important;
    gap: 1px;
    width: auto !important;
    padding: 0 3px !important;
  }

  .size {
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    font-weight: 600;
    line-height: 1;
  }

  .label {
    font: var(--ui-font);
    font-size: var(--ui-small);
    white-space: nowrap;
  }
</style>
