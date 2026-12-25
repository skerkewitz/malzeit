<script lang="ts">
  // The popup of Shadow (inspector spec, "Shadows in the inspector"). The colour of a custom one has a row of its own.
  import { MAX_SHADOW_BLUR, MAX_SHADOW_OFFSET } from "../engine";
  import ChoiceRow from "./ChoiceRow.svelte";
  import NumberField from "./NumberField.svelte";
  import type { ShadowChoice } from "./styleChoice";
  import { numbered, type StyleGiver } from "./styleGiver";
  import { SHADOW_CHOICES, SHADOW_SIDES } from "./styleLists";

  let { shadow, give }: { shadow: ShadowChoice; give: StyleGiver } = $props();

  /** In words, as there is room for them. */
  const LOOKS = SHADOW_CHOICES.map(({ icon: _, ...look }) => look);
  let custom = $derived(shadow.custom);
</script>

<ChoiceRow label="Shadow" items={LOOKS} selected={shadow.kind} onpick={(kind) => give.change({ shadow: kind })} />
{#if custom}
  <div class="setting">
    <span class="ui-key">Offset</span>
    <div class="pair">
      <NumberField label="Shadow to the right" detail="How far it lies to the right, or with a minus to the left" value={custom.x} min={-MAX_SHADOW_OFFSET} max={MAX_SHADOW_OFFSET} {...numbered(give, (x) => ({ shadow: { x } }))} />
      <NumberField label="Shadow down" detail="How far it lies down, or with a minus up" value={custom.y} min={-MAX_SHADOW_OFFSET} max={MAX_SHADOW_OFFSET} {...numbered(give, (y) => ({ shadow: { y } }))} />
    </div>
  </div>
  <div class="setting">
    <span class="ui-key">Blur</span>
    <NumberField label="Shadow blur" detail="0 for a sharp edge" value={custom.blur} max={MAX_SHADOW_BLUR} {...numbered(give, (blur) => ({ shadow: { blur } }))} />
  </div>
  <div class="setting">
    <span class="ui-key">Side</span>
    <ChoiceRow label="Side of the shadow" items={SHADOW_SIDES} selected={custom.side} onpick={(side) => give.change({ shadow: { inside: side === "inside" } })} />
  </div>
{/if}
{#if shadow.unseen}<p class="ui-hint">Shows once the shape has a fill.</p>{/if}
