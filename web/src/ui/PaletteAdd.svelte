<script lang="ts">
  // "+" of the colour picker (drawing-style spec, "The palette of the board"): puts the picker's colour
  // into the board's palette, with a name if one is typed.
  import { MAX_COLOR_NAME, MAX_OWN_COLORS, ownPaletteColors, withPaletteColor } from "../engine";
  import { boardPalette, changePalette } from "./boardPalette.svelte";
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import { colorName, inPalette } from "./styleLists";
  import { leave } from "./typedField";

  /** The colour without its opacity. */
  let { color }: { color: string } = $props();

  let name = $state("");
  let full = $derived(ownPaletteColors(boardPalette()).length >= MAX_OWN_COLORS);

  function add(): void {
    if (full) return;
    changePalette(withPaletteColor(boardPalette(), color, name));
    name = "";
  }

  function onKey(e: KeyboardEvent): void {
    e.stopPropagation();
    if (!(e.target instanceof HTMLInputElement)) return;
    if (e.key === "Enter") add();
    // Only the inspector's popup lets it come this far.
    else if (e.key === "Escape") {
      e.preventDefault();
      leave(e.target);
    }
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="add" onkeydown={onKey}>
  {#if inPalette(color)}
    <span class="there"><Icon name="check" size={14} /><span class="name">In the palette: {colorName(color)}</span></span>
  {:else}
    <input class="ui-field" aria-label="Name in the palette" placeholder="Name, if wanted" maxlength={MAX_COLOR_NAME} spellcheck="false" bind:value={name} />
    <Button class="ui-icon-btn ui-small" tip={{ label: "Add to the palette", detail: full ? `It has ${MAX_OWN_COLORS} colours of its own already` : "For everyone on this board" }} icon="plus" iconSize={14} disabled={full} onclick={add} />
  {/if}
</div>

<style>
  .add {
    display: flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    margin-top: 6px;
  }

  .add input {
    flex: 1;
    min-width: 0;
    height: 24px;
    padding: 0 5px;
  }

  .there {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    color: var(--ui-text-2);
  }

  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
