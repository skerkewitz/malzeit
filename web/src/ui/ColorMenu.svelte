<script lang="ts">
  // The button of a colour (drawing-style spec, "The palette"): it opens the palette with the colours
  // last used, where one click picks and closes, and from there the picker for any colour. While the
  // picker is open the objects show its colour (`onpreview`); closing it makes that one change
  // (`onpick`), whatever closes it: a press elsewhere, Escape or a key for the board. Ctrl+Z takes
  // back what the picker shows and closes it.
  import type { Snippet } from "svelte";
  import { opaque, paletteRows, withOpacity, type NamedColor } from "../engine";
  import { boardPalette } from "./boardPalette.svelte";
  import Button from "./Button.svelte";
  import type { Choice } from "./choice";
  import ChoiceRow from "./ChoiceRow.svelte";
  import ColorPicker from "./ColorPicker.svelte";
  import Icon from "./Icon.svelte";
  import PaletteAdd from "./PaletteAdd.svelte";
  import PaletteEditor from "./PaletteEditor.svelte";
  import Popup from "./Popup.svelte";
  import { recentColors, rememberColor } from "./recentColors.svelte";
  import { colorName, inPalette, isColor, keptOpacity, swatchLook, swatchOf, swatches } from "./styleLists";
  import type { Tip } from "./tooltip.svelte";

  let {
    label,
    tip,
    value,
    none,
    row,
    opacity = true,
    onpick,
    onpreview,
    trigger,
    triggerClass,
    pressed,
    takesFocus = false,
  }: {
    label: string;
    tip: Tip;
    /** The colour the objects share, the value of `none`, or null when they differ. */
    value: string | null;
    /** What the objects can have in place of a colour of their own, such as no fill. */
    none?: Choice | undefined;
    /** Colours of the object's own that the palette does not have, which stand before it. */
    row?: { name: string; colors: readonly NamedColor[] } | undefined;
    /** Whether the colour can let something through. */
    opacity?: boolean;
    onpick: (value: string) => void;
    /** Shows a colour on the objects while the picker is open; null ends it. */
    onpreview: (value: string | null) => void;
    /** What the button shows, for the colour in use now. */
    trigger: Snippet<[string | null]>;
    triggerClass: string;
    pressed?: boolean;
    /** As in Button.svelte. */
    takesFocus?: boolean;
  } = $props();

  /** What the picker shows first where there is no colour. */
  const FIRST = "#1971c2";

  let open = $state(false);
  let shown = $state<"palette" | "picker" | "editor">("palette");
  let picking = $derived(shown === "picker");
  /** The picker's colour before it is a change. */
  let draft: string | null = $state(null);
  /** The colour before the picker's first: `value` follows the picker. */
  let before: string | null = null;
  let panel: HTMLElement | undefined = $state();
  let now = $derived(draft ?? value);
  /** The palette holds colours without an opacity, and stands for them with any. */
  let recent = $derived(recentColors().filter((c) => (opacity || c === opaque(c)) && !inPalette(opaque(c))));
  /** The colour in use when the palette has none like it. */
  let own = $derived(isColor(now) && !inPalette(now) && !row?.colors.some((c) => c.value === now) ? now : null);

  /** Ends the picker: what it shows becomes a change, or goes with `drop`. */
  function finish(drop = false): void {
    const color = draft;
    draft = null;
    shown = "palette";
    if (color === null) return;
    if (drop || color === before) {
      onpreview(null);
      return;
    }
    if (!inPalette(opaque(color))) rememberColor(color);
    onpick(color);
  }

  function setOpen(next: boolean): void {
    open = next;
    if (!next) finish();
  }

  function pick(color: string): void {
    draft = null;
    open = false;
    onpick(color);
  }

  function show(color: string): void {
    if (draft === null) before = value;
    draft = color;
    onpreview(color);
  }

  const MODIFIERS = new Set(["Shift", "Control", "Alt", "Meta", "Tab", "Escape"]);

  /** Before the board sees the key, so that its change comes after the colour's. */
  function boardKey(e: KeyboardEvent): void {
    if (!open || !picking || MODIFIERS.has(e.key)) return;
    const inside = panel?.contains(e.target as Node);
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" && draft !== null && !(inside && e.target instanceof HTMLInputElement)) {
      e.preventDefault();
      e.stopPropagation();
      finish(true);
      open = false;
    } else if (!inside) setOpen(false);
  }

  // Also when the controls go away with it.
  $effect(() => () => finish());
</script>

<svelte:window onkeydowncapture={boardKey} />

<Popup {label} role="dialog" floating content={shown} panelClass="ui-panel colors" bind:open={() => open, setOpen}>
  {#snippet button(opener)}
    <Button {...opener} class={triggerClass} {tip} name={label} aria-pressed={pressed} {takesFocus}>{@render trigger(now)}</Button>
  {/snippet}
  <div bind:this={panel}>
    {#if shown !== "palette"}
      <div class="head">
        <Button class="ui-icon-btn ui-small back" tip={{ label: "Back to the palette" }} icon="chevronDown" iconSize={12} onclick={() => (shown = "palette")} />
        <h3 class="ui-title">{picking ? label : "Palette of this board"}</h3>
      </div>
    {/if}
    {#if picking}
      <ColorPicker value={isColor(now) ? now : FIRST} {opacity} onpick={show} />
      <PaletteAdd color={opaque(isColor(now) ? now : FIRST)} />
    {:else if shown === "editor"}
      <PaletteEditor />
    {:else}
      {#if none}
        <Button class="ui-text-btn wide" aria-pressed={now === none.value} onclick={() => pick(none.value)}><span class={["ui-color", swatchLook(none.value)]}></span>{none.name}</Button>
      {/if}
      {#each [...(row ? [row] : []), ...paletteRows(boardPalette())] as { name, colors } (name)}
        <ChoiceRow look="swatches" label={name} items={swatches(colors)} selected={now && opaque(now)} onpick={(color) => pick(opacity ? withOpacity(color, keptOpacity(now)) : color)} />
      {/each}
      {#if recent.length}
        <span class="ui-group-title" aria-hidden="true">Recently used</span>
        <div class="recent"><ChoiceRow look="swatches" label="Recently used" items={swatches(recent.map((c) => ({ name: colorName(c), value: c })))} selected={now} onpick={pick} /></div>
      {/if}
      {#if own}
        <Button class="ui-text-btn wide" tip={{ label: "Change this colour" }} name="Current colour {colorName(own)}" onclick={() => (shown = "picker")}><span class="ui-color" style:background={swatchOf(own)}></span>{colorName(own)}</Button>
      {/if}
      <Button class="ui-text-btn wide" onclick={() => (shown = "picker")}><span class="ui-color any"></span>Custom…<span class="ahead"><Icon name="chevronDown" size={12} /></span></Button>
      <Button class="ui-text-btn wide" onclick={() => (shown = "editor")}><Icon name="edit" size={14} />Edit palette…<span class="ahead"><Icon name="chevronDown" size={12} /></span></Button>
    {/if}
  </div>
</Popup>

<style>
  :global(.colors) {
    width: 212px;
    padding: 8px;
  }

  :global(.colors .ui-swatches) {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 2px;
    margin-bottom: 2px;
  }

  :global(.colors .ui-swatch) {
    width: 100%;
    height: 26px;
  }

  :global(.colors .ui-swatch .ui-color) {
    width: 20px;
    height: 20px;
  }

  :global(.colors .wide) {
    display: flex;
    width: 100%;
    height: 28px;
    padding: 0 6px;
  }

  .ui-group-title {
    margin: 4px 6px 2px;
  }

  .any {
    background: conic-gradient(#f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
  }

  .head {
    display: flex;
    align-items: center;
    gap: 2px;
    margin: -4px 0 4px -4px;
  }

  :global(.colors .back) {
    transform: rotate(90deg);
  }

  .ahead {
    display: flex;
    margin-left: auto;
    color: var(--ui-text-2);
    transform: rotate(-90deg);
  }
</style>
