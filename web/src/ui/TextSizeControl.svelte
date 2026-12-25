<script lang="ts">
  // The size of text (drawing-style spec, "The text size control"): the five of TEXT_SIZES side by
  // side, and a field with the exact size, for any other. A size picked or typed is one change.
  import { MAX_TEXT_SIZE, MIN_TEXT_SIZE } from "../engine";
  import ChoiceRow from "./ChoiceRow.svelte";
  import { shownSize, SIZES } from "./styleLists";
  import { numberField } from "./typedField";

  let {
    value,
    onsize,
    onpreview,
  }: {
    /** The size the texts share, null when they differ. */
    value: number | null;
    onsize: (value: number) => void;
    /** Shows a size that is being typed; null ends that. */
    onpreview: (value: number | null) => void;
  } = $props();

  let shown = $derived(shownSize(value));
</script>

<div class="sizes">
  <ChoiceRow label="Text size" items={SIZES} selected={shown === "" ? null : Number(shown)} onpick={onsize} />
  <input
    class="ui-field number"
    type="number"
    inputmode="decimal"
    aria-label="Exact text size"
    min={MIN_TEXT_SIZE}
    max={MAX_TEXT_SIZE}
    step="1"
    {@attach numberField({ shown: () => shown, take: (size) => onsize(size), preview: onpreview })}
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
