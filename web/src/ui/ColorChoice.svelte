<script lang="ts">
  // A few colours side by side, one click each, and after them the button for all others
  // (drawing-style spec, "The palette"). That button shows the colour in use when it is none of the few.
  import { opaque, withOpacity } from "../engine";
  import type { Choice } from "./choice";
  import ChoiceRow from "./ChoiceRow.svelte";
  import ColorMenu from "./ColorMenu.svelte";
  import { colorName, isColor, keptOpacity, swatchOf } from "./styleLists";

  let {
    label,
    more,
    items,
    value,
    none,
    opacityApart = false,
    onpick,
    onpreview,
  }: {
    /** The name of the few, left out where the panel around them has it. */
    label?: string;
    /** The name of the button for the others. */
    more: string;
    items: readonly Choice[];
    value: string | null;
    /** What stands before the colours, as in ColorMenu.svelte. */
    none?: Choice;
    /** The opacity has a field of its own beside these, so the button does not show it. */
    opacityApart?: boolean;
    onpick: (value: string) => void;
    onpreview: (value: string | null) => void;
  } = $props();

  const few = (color: string) => items.some((c) => c.value === color);
  /** Whether the button shows `color`, because the few do not show all of it. */
  const other = (color: string | null) => color !== null && !few(opacityApart ? opaque(color) : color);
</script>

<div class="choice" style:--count={items.length + 1}>
  <ChoiceRow {...label && { label }} look="swatches" {items} selected={value && opaque(value)} onpick={(color) => onpick(!isColor(color) ? color : withOpacity(color, keptOpacity(value)))} />
  <ColorMenu label={more} tip={{ label: more, ...(other(value) && { detail: colorName(value) }) }} {value} {none} {onpick} {onpreview} triggerClass="ui-swatch" pressed={value !== null && !few(opaque(value))}>
    {#snippet trigger(now)}<span class={["ui-color", { any: !other(now) }]} style:background={now && other(now) ? swatchOf(now) : undefined}></span>{/snippet}
  </ColorMenu>
</div>

<style>
  .choice {
    display: grid;
    grid-template-columns: repeat(var(--count), minmax(0, var(--swatch, 24px)));
    gap: var(--swatch-gap, 1px);
  }

  .choice > :global(.ui-swatches) {
    display: contents;
  }

  .choice > :global(.ui-swatches .ui-swatch),
  .choice > :global(.ui-popup),
  .choice > :global(.ui-popup > .ui-swatch) {
    width: 100%;
  }

  .any {
    border-radius: 50%;
    background: conic-gradient(#f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
  }
</style>
