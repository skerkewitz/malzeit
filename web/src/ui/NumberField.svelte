<script lang="ts">
  // A field of the inspector for one number, which may differ between the selected objects.
  import { tooltip } from "./tooltip.svelte";
  import { numberField } from "./typedField";

  let {
    label,
    detail,
    value,
    min = 0,
    max,
    step = "any",
    ontake,
    onpreview,
  }: {
    label: string;
    /** What the tooltip says about it. */
    detail: string;
    /** null when the objects differ. */
    value: number | null;
    /** The least and the largest value the arrow keys reach, and what they step on. */
    min?: number;
    max: number;
    step?: number | "any";
    ontake: (value: number) => void;
    /** Shows a number that is being typed; null ends that. */
    onpreview: (value: number | null) => void;
  } = $props();

  let shown = $derived(value === null ? "" : String(value));
</script>

<input
  class="ui-field"
  type="number"
  inputmode="decimal"
  {step}
  aria-label={label}
  {min}
  {max}
  placeholder={value === null ? "Mixed" : ""}
  {@attach tooltip(() => ({ label, detail }))}
  {@attach numberField({ shown: () => shown, take: ontake, preview: onpreview })}
/>

<style>
  input {
    width: 72px;
    min-width: 0;
  }
</style>
