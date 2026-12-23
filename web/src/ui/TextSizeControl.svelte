<script lang="ts">
  // The size of text (drawing-style spec, "The text size control"): the five of TEXT_SIZES side by
  // side, and a field with the exact size, for any other. A size picked or typed is one change.
  import { MAX_TEXT_SIZE, MIN_TEXT_SIZE } from "../engine";
  import ChoiceRow from "./ChoiceRow.svelte";
  import { shownSize, SIZES } from "./styleLists";

  let {
    value,
    onsize,
  }: {
    /** The size the texts share, null when they differ. */
    value: number | null;
    onsize: (value: number) => void;
  } = $props();

  let input: HTMLInputElement | undefined = $state();
  let shown = $derived(shownSize(value));

  /** A size typed into the field, kept between the limits; nothing for an empty field. */
  function typed(field: HTMLInputElement): void {
    const size = Number(field.value);
    if (field.value.trim() !== "" && Number.isFinite(size)) onsize(size);
    // What the board has now, also when that is what it had.
    field.value = shown;
  }

  /** A press elsewhere takes the typed size first, for the texts it was typed for: the press can select
   * others. */
  function pressed(e: PointerEvent): void {
    if (input && document.activeElement === input && e.target !== input) input.blur();
  }
</script>

<svelte:window onpointerdowncapture={pressed} />

<div class="sizes">
  <ChoiceRow label="Text size" items={SIZES} selected={shown === "" ? null : Number(shown)} onpick={onsize} />
  <input
    bind:this={input}
    class="ui-field number"
    type="number"
    inputmode="decimal"
    aria-label="Exact text size"
    min={MIN_TEXT_SIZE}
    max={MAX_TEXT_SIZE}
    step="1"
    value={shown}
    onchange={(e) => typed(e.currentTarget)}
    onkeydown={(e) => {
      // Keys are the field's; Enter takes the size and gives the keys back to the board.
      e.stopPropagation();
      if (e.key === "Enter") e.currentTarget.blur();
    }}
  />
</div>

<style>
  .sizes {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  .sizes :global(.ui-segments) {
    flex: 1;
    min-width: 0;
  }

  /* The attribute lets it win over the inspector's own rule for the buttons in its rows. */
  .sizes :global(.ui-segments button[aria-pressed]) {
    min-width: 0;
    padding: 0 2px;
  }

  /* No number arrows, as in WidthControl.svelte. */
  .number {
    width: 46px;
    flex: none;
    padding: 0 5px;
    appearance: textfield;
  }

  .number::-webkit-inner-spin-button {
    appearance: none;
    margin: 0;
  }
</style>
