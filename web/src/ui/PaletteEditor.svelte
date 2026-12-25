<script lang="ts">
  // The colours of the board's palette, to name and to take out (drawing-style spec, "The palette of
  // the board"). A name is taken when its field is left, by Enter, or when the panel closes.
  import { MAX_COLOR_NAME, paletteRows, withBuiltIns, withoutPaletteColor, withPaletteColor } from "../engine";
  import { boardPalette, changePalette } from "./boardPalette.svelte";
  import Button from "./Button.svelte";
  import { leave as leaveField } from "./typedField";

  let typing: { color: string; text: string } | null = null;
  let rows = $derived(paletteRows(boardPalette()));
  let changed = $derived(withBuiltIns(boardPalette()));
  /** Whether malzeit's colours are not all there as they were. */
  let restorable = $derived(Object.keys(changed).length < Object.keys(boardPalette()).length);

  function rename(): void {
    const named = typing;
    typing = null;
    if (!named || !paletteRows(boardPalette()).some((row) => row.colors.some((c) => c.value === named.color))) return;
    changePalette(withPaletteColor(boardPalette(), named.color, named.text));
  }

  function leave(field: HTMLInputElement, color: string): void {
    rename();
    // An empty name gives the colour the one it has without: malzeit's, or its value.
    field.value = paletteRows(boardPalette()).flatMap((row) => row.colors).find((c) => c.value === color)?.name ?? "";
  }

  function onKey(e: KeyboardEvent): void {
    if (!(e.target instanceof HTMLInputElement)) return;
    e.stopPropagation();
    if (e.key === "Enter") e.target.blur();
    // Only the inspector's popup lets it come this far.
    else if (e.key === "Escape") {
      e.preventDefault();
      leaveField(e.target);
    }
  }

  $effect(() => rename);
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="editor" onkeydown={onKey}>
  {#each rows as row (row.name)}
    <div role="group" aria-label={row.name}>
      <span class="ui-group-title" aria-hidden="true">{row.name}</span>
      {#each row.colors as color (color.value)}
        <div class="line">
          <span class="ui-color" style:background={color.value}></span>
          <input
            class="ui-field"
            aria-label="Name of {color.name}"
            maxlength={MAX_COLOR_NAME}
            spellcheck="false"
            value={color.name}
            oninput={(e) => (typing = { color: color.value, text: e.currentTarget.value })}
            onblur={(e) => leave(e.currentTarget, color.value)}
          />
          <Button class="ui-icon-btn ui-small" tip={{ label: "Take out of the palette", detail: "Objects keep the colour" }} name="Take {color.name} out of the palette" icon="minus" iconSize={14} onclick={() => changePalette(withoutPaletteColor(boardPalette(), color.value))} />
        </div>
      {/each}
    </div>
  {:else}
    <p class="empty">The palette is empty.</p>
  {/each}
  {#if restorable}
    <Button class="ui-text-btn wide" tip={{ label: "Bring back malzeit's colours", detail: "Under their own names; those added to the board stay" }} onclick={() => changePalette(changed)}>Bring back malzeit's colours</Button>
  {/if}
</div>

<style>
  .editor {
    display: grid;
    gap: 4px;
  }

  .ui-group-title {
    display: block;
    margin: 4px 2px 2px;
  }

  .line {
    display: grid;
    grid-template-columns: 20px minmax(0, 1fr) auto;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding-left: 2px;
  }

  .line .ui-color {
    width: 18px;
    height: 18px;
  }

  .line input {
    height: 24px;
    padding: 0 5px;
  }

  .empty {
    margin: 4px;
    color: var(--ui-text-2);
  }
</style>
