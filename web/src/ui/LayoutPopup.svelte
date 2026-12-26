<script lang="ts">
  // The popup of Layout (inspector spec, "The popup of Layout", "Text width in the inspector"): how a text lies in its shape, and the width of
  // loose texts.
  import type { TextFit } from "../engine";
  import ChoiceRow from "./ChoiceRow.svelte";
  import type { StyleChoice } from "./styleChoice";
  import { numbered, type StyleGiver } from "./styleGiver";
  import { ALIGNS, FITS } from "./styleLists";
  import TextWidthControl from "./TextWidthControl.svelte";

  let { choice, give }: { choice: StyleChoice; give: StyleGiver } = $props();

  let text = $derived(choice.shape?.text);

  const SAYS: Record<TextFit, string> = {
    shrink: "The text gets smaller until it fits the shape.",
    grow: "The shape gets taller with its text.",
    overflow: "The text keeps its size and can run out of the shape.",
  };
</script>

{#if text}
  <div class="setting">
    <span class="ui-key">Align</span>
    <ChoiceRow label="Text alignment" items={ALIGNS} selected={text.align} onpick={(textAlign) => give.change({ textAlign })} />
  </div>
  <div class="setting">
    <span class="ui-key">Fit</span>
    <ChoiceRow label="Text fit" items={FITS} selected={text.fit} onpick={(textFit) => give.change({ textFit })} />
  </div>
  {#if text.fit}<p class="ui-hint">{SAYS[text.fit]}</p>{/if}
{/if}
{#if choice.textWidth}
  <div class="setting">
    <span class="ui-key">Width</span>
    <TextWidthControl value={choice.textWidth.value} onwidth={(textWidth) => give.change({ textWidth })} onpreview={numbered(give, (textWidth) => ({ textWidth })).onpreview} />
  </div>
{/if}
