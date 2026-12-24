<script lang="ts">
  // The width of texts (inspector spec, "Text width in the inspector" and "Take the width away in the
  // inspector"): a field with the number, and a button that takes it away. Each is one change.
  import { MAX_TEXT_WIDTH } from "../engine";
  import Button from "./Button.svelte";
  import { shownSize } from "./styleLists";
  import { tooltip } from "./tooltip.svelte";

  let {
    value,
    onwidth,
  }: {
    /** The width the texts share: "auto" when none has one, null when they differ. */
    value: number | "auto" | null;
    /** Gives them a width, or takes it away with null. */
    onwidth: (value: number | null) => void;
  } = $props();

  let input: HTMLInputElement | undefined = $state();
  let shown = $derived(value === "auto" ? "" : shownSize(value));

  function typed(field: HTMLInputElement): void {
    const width = Number(field.value);
    if (field.value.trim() !== "" && Number.isFinite(width) && width > 0) onwidth(width);
    // What the board has now, also when that is what it had.
    field.value = shown;
  }

  /** A press elsewhere takes the typed width first, for the texts it was typed for. */
  function pressed(e: PointerEvent): void {
    if (input && document.activeElement === input && e.target !== input) input.blur();
  }
</script>

<svelte:window onpointerdowncapture={pressed} />

<div>
  <input
    bind:this={input}
    class="ui-field"
    type="number"
    inputmode="decimal"
    aria-label="Text width"
    {@attach tooltip(() => ({ label: "Text width", detail: "Lines wrap here. Dragging a side of the text sets it too" }))}
    min="1"
    max={MAX_TEXT_WIDTH}
    value={shown}
    placeholder={value === "auto" ? "Auto" : value === null ? "Mixed" : ""}
    onchange={(e) => typed(e.currentTarget)}
    onkeydown={(e) => {
      // Keys are the field's; Enter takes the width and gives the keys back to the board.
      e.stopPropagation();
      if (e.key === "Enter") e.currentTarget.blur();
    }}
  />
  <Button class="ui-icon-btn ui-small" tip={{ label: "No width", detail: "Lines break only where typed" }} icon="close" iconSize={14} disabled={value === "auto"} onclick={() => onwidth(null)} />
</div>

<style>
  div {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  input {
    width: 72px;
  }
</style>
