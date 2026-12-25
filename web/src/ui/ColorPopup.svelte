<script lang="ts" module>
  /** Whether the whole palette is in sight, for every colour and until the page is reloaded (inspector spec, "All colours in the colour
   * popup"). */
  const all = $state({ shown: false });
</script>

<script lang="ts">
  // What the popup of every colour in the inspector holds (inspector spec, "The colour popup"): the kinds, where there are several, the few
  // colours for the property, those used last, the whole palette when it is unfolded, and any colour. Unlike ColorMenu.svelte, which
  // makes the last colour a change when it closes, this stays open, so each colour is a change when it is let go.
  import { type Snippet, untrack } from "svelte";
  import { opaque, paletteRows, withOpacity } from "../engine";
  import { boardPalette } from "./boardPalette.svelte";
  import { burstOf } from "./burst";
  import Button from "./Button.svelte";
  import type { Choice } from "./choice";
  import ChoiceRow from "./ChoiceRow.svelte";
  import ColorPicker from "./ColorPicker.svelte";
  import Icon from "./Icon.svelte";
  import PaletteAdd from "./PaletteAdd.svelte";
  import PaletteEditor from "./PaletteEditor.svelte";
  import { recentColors, rememberColor } from "./recentColors.svelte";
  import { colorName, inPalette, isColor, keptOpacity, swatches } from "./styleLists";

  let {
    label,
    items,
    value,
    kinds,
    opacity = true,
    of = "",
    note,
    between,
    after,
    onpick,
    onpreview,
  }: {
    /** What the colours are for, for screen readers. */
    label: string;
    items: readonly Choice[];
    /** The colour the objects share, the value for none of their own, or null when they differ. */
    value: string | null;
    kinds?: { label: string; items: readonly Choice[]; selected: string | null; onpick: (kind: string) => void } | undefined;
    /** Whether the colour can let something through. */
    opacity?: boolean;
    /** What the colour is for now, where that can change, as with the two ends of a gradient. */
    of?: string;
    /** What else has the colour. */
    note?: string | undefined;
    /** What stands between the kinds and the colours, and after them all. */
    between?: Snippet | undefined;
    after?: Snippet | undefined;
    onpick: (color: string) => void;
    /** Shows a colour that is no change yet; null ends that. */
    onpreview: (color: string | null) => void;
  } = $props();

  /** Where the picker starts while the objects differ. */
  const FIRST = "#1971c2";

  let editing = $state(false);
  /** The picker's colour before it is a change. */
  let draft: string | null = $state(null);
  /** The colour before the first one shown: `value` follows what is shown. */
  let before: string | null = null;
  /** The last colour of the picker, which counts as used once it is done with. */
  let tried: string | null = null;
  let now = $derived(draft ?? value);
  let shown = $derived(isColor(now) ? now : FIRST);
  let recent = $derived(recentColors().filter((c) => (opacity || c === opaque(c)) && !inPalette(opaque(c))));
  const burst = burstOf(() => settle());

  function show(color: string): void {
    if (draft === null) before = value;
    draft = color;
    onpreview(color);
  }

  /** Makes what the picker shows one change. */
  function settle(): void {
    burst.stop();
    const color = draft;
    draft = null;
    if (color === null) return;
    if (color === before) return onpreview(null);
    tried = color;
    onpick(color);
  }

  function pick(color: string): void {
    settle();
    onpick(color);
  }

  const kept = (color: string) => (opacity ? withOpacity(color, keptOpacity(now)) : color);

  /** Any other key than those of a burst ends it before it does something, such as undo. */
  function pressed(e: KeyboardEvent): void {
    if (!["Shift", "Control", "Meta", "Alt"].includes(e.key) && !e.key.startsWith("Arrow")) burst.settle();
  }

  $effect(() => {
    void of;
    return () =>
      untrack(() => {
        settle();
        if (tried !== null && !inPalette(opaque(tried))) rememberColor(tried);
        tried = null;
      });
  });
</script>

<svelte:window onpointerdowncapture={burst.settle} onkeydowncapture={pressed} />

{#if editing}
  <div class="head">
    <Button class="ui-icon-btn ui-small back" tip={{ label: "Back to the colours" }} icon="chevronDown" iconSize={12} onclick={() => (editing = false)} />
    <h4 class="ui-title">Palette of this board</h4>
  </div>
  <PaletteEditor />
{:else}
  {#if kinds}<ChoiceRow label={kinds.label} items={kinds.items} selected={kinds.selected} onpick={kinds.onpick} />{/if}
  {@render between?.()}
  <div class="hues">
    <ChoiceRow {label} look="swatches" {items} selected={now && opaque(now)} onpick={(color) => pick(kept(color))} />
    {#if recent.length}
      <span class="ui-group-title" aria-hidden="true">Recently used</span>
      <ChoiceRow look="swatches" label="Recently used" items={swatches(recent.map((c) => ({ name: colorName(c), value: c })))} selected={now} onpick={pick} />
    {/if}
    <Button class="ui-text-btn fold" aria-expanded={all.shown} onclick={() => (all.shown = !all.shown)}>All colours<span class={["arrow", { up: all.shown }]}><Icon name="chevronDown" size={12} /></span></Button>
    {#if all.shown}
      {#each paletteRows(boardPalette()) as { name, colors } (name)}
        <ChoiceRow look="swatches" label={name} items={swatches(colors)} selected={now && opaque(now)} onpick={(color) => pick(kept(color))} />
      {/each}
      <Button class="ui-text-btn fold" onclick={() => (editing = true)}><Icon name="edit" size={14} />Edit palette…</Button>
    {/if}
  </div>
  {#if note}<p class="ui-hint">{note}</p>{/if}
  {#if now === null || isColor(now)}
    <div class="any">
      <ColorPicker short value={shown} mixed={now === null} {opacity} onpick={show} onend={(soon) => (soon ? burst.wait() : settle())} />
      {#if now !== null}<PaletteAdd color={opaque(shown)} />{/if}
    </div>
  {/if}
  {@render after?.()}
{/if}

<style>
  .hues {
    display: grid;
    gap: 4px;
  }

  .hues :global(.ui-swatches) {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 4px 0;
  }

  .hues :global(.ui-swatch) {
    width: 28px;
    height: 26px;
    justify-self: center;
  }

  /* The edge of the chosen one lies inside its circle, which stays as large as the others (inspector spec, "How a selected colour looks"). */
  .hues :global(.ui-swatch .ui-color) {
    width: 20px;
    height: 20px;
    border-radius: 50%;
  }

  .hues :global(.ui-swatch[aria-pressed="true"]) {
    box-shadow: none;
  }

  .hues :global(.ui-swatch[aria-pressed="true"] .ui-color) {
    box-shadow: inset 0 0 0 3px var(--ui-accent);
  }

  .hues :global(.ui-swatch[aria-pressed="true"] .ui-color.ui-near) {
    box-shadow:
      inset 0 0 0 3px var(--ui-accent),
      inset 0 0 0 4.5px #fff;
  }

  .hues :global(.fold) {
    justify-self: start;
    padding: 0 5px;
    color: var(--ui-text-2);
  }

  .arrow {
    display: flex;
  }

  .arrow.up {
    transform: rotate(180deg);
  }

  .ui-group-title {
    margin: 2px 5px 0;
  }

  .head {
    display: flex;
    align-items: center;
    gap: 2px;
    margin: -4px 0 -4px -6px;
  }

  .head :global(.back) {
    transform: rotate(90deg);
  }
</style>
