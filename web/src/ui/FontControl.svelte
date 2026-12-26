<script lang="ts">
  // The font of text (drawing-style spec, "Fonts"): malzeit's four, each name in its own font. Pointing at
  // one shows it on the objects in this browser alone, and leaving it shows what they have again.
  import { onDestroy } from "svelte";
  import type { StyleChanges } from "../engine";
  import Button from "./Button.svelte";
  import { FONTS, SYSTEM_FONT, type FontChoice } from "./styleLists";

  let {
    value,
    list = false,
    onchange,
    onpreview,
  }: {
    value: FontChoice | null;
    /** One below the other, where there is room, in place of two by two. */
    list?: boolean;
    onchange: (changes: StyleChanges) => void;
    onpreview: (changes: StyleChanges | null) => void;
  } = $props();

  /** The font before one was pointed at: while another is only shown, the control goes on telling the one the
   * objects have. */
  let before = $state.raw<{ value: FontChoice | null } | null>(null);
  let shown = $derived(before ? before.value : value);

  function point(font: (typeof FONTS)[number]): void {
    before ??= { value };
    onpreview({ font: font.value });
  }

  function leave(): void {
    if (!before) return;
    before = null;
    onpreview(null);
  }

  function pick(font: (typeof FONTS)[number]): void {
    before = null;
    onchange({ font: font.value });
  }

  onDestroy(leave);
</script>

<div class={["fonts", { list }]}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="ui-segments" role="group" aria-label="Font" onpointerleave={leave}>
    {#each FONTS as font (font.value)}
      <Button name={`${font.name} font`} tip={{ label: font.name, detail: font.detail }} aria-pressed={shown === font.value} onpointerenter={() => point(font)} onclick={() => pick(font)}>
        <span class="name" style:font-family={font.family}>{font.name}</span>
      </Button>
    {/each}
  </div>
  {#if shown === SYSTEM_FONT.value}
    <span class="system">{SYSTEM_FONT.detail}</span>
  {/if}
</div>

<style>
  .fonts {
    min-width: 0;
  }

  .fonts .ui-segments {
    display: grid;
    grid-template-columns: 2fr 3fr;
    row-gap: 2px;
  }

  .list .ui-segments {
    display: block;
    max-height: 132px;
    overflow-y: auto;
    padding: 3px;
  }

  .list .ui-segments :global(button) {
    display: flex;
    width: 100%;
    height: 28px;
    padding: 0 8px;
  }

  .list .name {
    font-size: 14px;
  }

  .name {
    font-size: 12px;
    line-height: 20px;
    white-space: nowrap;
  }

  .system {
    color: var(--ui-text-2);
    font-size: var(--ui-small);
  }
</style>
