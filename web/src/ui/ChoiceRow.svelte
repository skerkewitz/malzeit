<script lang="ts" generics="T extends string | number">
  // A choice of one value out of a few, all in sight: a button each, the chosen one pressed.
  // Each button shows its choice's icon or swatch, else what `children` draws for it, else its
  // name. ChoiceMenu.svelte is the same choice behind one button.
  import type { Snippet } from "svelte";
  import Button from "./Button.svelte";
  import type { Choice } from "./choice";
  import { isColor, nearAccent, swatchLook, swatchOf } from "./styleLists";

  let {
    label,
    items,
    selected,
    onpick,
    look = "segments",
    buttonClass,
    iconSize = 16,
    disabled = false,
    takesFocus = false,
    children,
  }: {
    /** The name of the group; left out where the panel around it has the name. */
    label?: string;
    items: readonly Choice<T>[];
    /** The chosen value; null when the objects differ. */
    selected: T | null;
    onpick: (value: T) => void;
    /** Joined segments, in one row or in rows of four or five; colour swatches; or loose buttons in the
     * row around them, with a look of their own. */
    look?: "segments" | "fours" | "fives" | "swatches" | "loose";
    buttonClass?: string;
    iconSize?: number;
    disabled?: boolean;
    /** As in Button.svelte. */
    takesFocus?: boolean;
    children?: Snippet<[Choice<T>]>;
  } = $props();

  const LOOKS = { segments: "ui-segments", fours: "ui-segments ui-fours", fives: "ui-segments ui-fives", swatches: "ui-swatches", loose: "ui-loose" } as const;
</script>

<div class={LOOKS[look]} role={label ? "group" : undefined} aria-label={label}>
  {#each items as item (item.value)}
    <Button
      class={buttonClass ?? (look === "swatches" ? "ui-swatch" : undefined)}
      tip={{ label: item.name, key: item.key, detail: item.off ?? item.detail }}
      name={item.spoken}
      icon={item.icon}
      {iconSize}
      aria-pressed={selected === item.value}
      aria-disabled={item.off ? "true" : undefined}
      {disabled}
      {takesFocus}
      onclick={() => !item.off && onpick(item.value)}
    >
      {#if item.swatch !== undefined}
        <span class={["ui-color", swatchLook(item.swatch), { "ui-near": isColor(item.swatch) && nearAccent(item.swatch) }]} style:background={swatchOf(item.swatch)}></span>
      {:else if children}
        {@render children(item)}
      {:else if !item.icon}
        <span class="ui-label">{item.name}</span>
      {/if}
    </Button>
  {/each}
</div>
