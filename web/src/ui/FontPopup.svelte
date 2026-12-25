<script lang="ts">
  // The popup of Font (inspector spec, "The popup of Font"): the fonts, each in its own, and what of size, weight and letter spacing the
  // objects have.
  import { LETTER_SPACING, MAX_TEXT_SIZE, MIN_TEXT_SIZE } from "../engine";
  import Button from "./Button.svelte";
  import ChoiceRow from "./ChoiceRow.svelte";
  import FontControl from "./FontControl.svelte";
  import NumberField from "./NumberField.svelte";
  import type { StyleChoice } from "./styleChoice";
  import { numbered, type StyleGiver } from "./styleGiver";
  import { shownSize, shownSpacing, SIZES, WEIGHTS } from "./styleLists";

  let { choice, give }: { choice: StyleChoice; give: StyleGiver } = $props();

  let sized = $derived(choice.shape ?? choice.texts);
  let shown = $derived(shownSize(choice.shape ? choice.shape.textSize : (choice.texts?.size ?? null)));
  let size = $derived(shown === "" ? null : Number(shown));

  /** A typed letter spacing in percent, as a share between the least and the most. */
  const spacingOf = (typed: number) => Math.min(LETTER_SPACING.max, Math.max(LETTER_SPACING.min, Math.round(typed * 10) / 1000));
  const step = (by: 1 | -1) => size !== null && give.change({ textSize: size + by });
</script>

{#if choice.font}<FontControl list value={choice.font.value} onchange={(changes) => give.change(changes)} onpreview={(changes) => give.preview(changes)} />{/if}
{#if sized}
  <div class="setting">
    <span class="ui-key">Size</span>
    <div class="pair">
      <Button class="ui-icon-btn ui-small" tip={{ label: "One size smaller" }} icon="minus" iconSize={14} disabled={size === null || size <= MIN_TEXT_SIZE} onclick={() => step(-1)} />
      <NumberField label="Exact text size" detail="Any size from {MIN_TEXT_SIZE} to {MAX_TEXT_SIZE}" value={size} min={MIN_TEXT_SIZE} max={MAX_TEXT_SIZE} step={1} {...numbered(give, (textSize) => ({ textSize }))} />
      <Button class="ui-icon-btn ui-small" tip={{ label: "One size larger" }} icon="plus" iconSize={14} disabled={size === null || size >= MAX_TEXT_SIZE} onclick={() => step(1)} />
    </div>
    <span class="ui-key">Common</span>
    <ChoiceRow label="Text size" items={SIZES} selected={size} onpick={(textSize) => give.change({ textSize })} />
  </div>
{/if}
{#if choice.lettered}
  <div class="setting">
    <span class="ui-key">Weight</span>
    <ChoiceRow label="Weight" items={WEIGHTS} selected={choice.lettered.weight} onpick={(weight) => give.change({ weight })} />
  </div>
  <div class="setting">
    <span class="ui-key">Spacing</span>
    <div class="pair">
      <NumberField label="Letter spacing" detail="The room between letters, in percent of the text size" value={shownSpacing(choice.lettered.spacing)} min={100 * LETTER_SPACING.min} max={100 * LETTER_SPACING.max} step={1} {...numbered(give, (typed) => ({ letterSpacing: spacingOf(typed) }))} />
      <span class="ui-key">%</span>
    </div>
  </div>
{/if}

<style>
  .setting {
    row-gap: 6px;
  }
</style>
