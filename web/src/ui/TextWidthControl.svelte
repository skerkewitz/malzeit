<script lang="ts">
  // The width of texts (inspector spec, "Text width in the inspector" and "Take the width away in the
  // inspector"): a field with the number, and a button that takes it away. Each is one change.
  import { MAX_TEXT_WIDTH } from "../engine";
  import Button from "./Button.svelte";
  import { shownSize } from "./styleLists";
  import { tooltip } from "./tooltip.svelte";
  import { numberField } from "./typedField";

  let {
    value,
    onwidth,
    onpreview,
  }: {
    /** The width the texts share: "auto" when none has one, null when they differ. */
    value: number | "auto" | null;
    /** Gives them a width, or takes it away with null. */
    onwidth: (value: number | null) => void;
    /** Shows a width that is being typed; null ends that. */
    onpreview: (value: number | null) => void;
  } = $props();

  let shown = $derived(value === "auto" ? "" : shownSize(value));

  function typed(width: number): void {
    if (width > 0) onwidth(width);
  }
</script>

<div>
  <input
    class="ui-field"
    type="number"
    inputmode="decimal"
    aria-label="Text width"
    {@attach tooltip(() => ({ label: "Text width", detail: "Lines wrap here. Dragging a side of the text sets it too" }))}
    min="1"
    max={MAX_TEXT_WIDTH}
    placeholder={value === "auto" ? "Auto" : value === null ? "Mixed" : ""}
    {@attach numberField({ shown: () => shown, take: typed, preview: (width) => onpreview(width !== null && width > 0 ? width : null) })}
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
