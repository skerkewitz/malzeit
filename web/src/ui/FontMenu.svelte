<script lang="ts">
  // The font in the quick bar, beside the text size: a button with two letters in it, which opens its
  // control below it.
  import type { StyleChanges } from "../engine";
  import Button from "./Button.svelte";
  import FontControl from "./FontControl.svelte";
  import Icon from "./Icon.svelte";
  import Popup from "./Popup.svelte";
  import { FONTS, nameOf, SYSTEM_FONT, type FontChoice } from "./styleLists";

  let { value, onchange, onpreview }: { value: FontChoice | null; onchange: (changes: StyleChanges) => void; onpreview: (changes: StyleChanges | null) => void } = $props();

  let family = $derived(FONTS.find((f) => f.value === value)?.family);
</script>

<Popup label="Font of the text" role="dialog" panelClass="ui-panel font-popup">
  {#snippet button(opener)}
    <Button {...opener} class="ui-icon-btn ui-small menu-btn" tip={{ label: "Font", detail: nameOf([...FONTS, SYSTEM_FONT], value) }} name="Font">
      <span class="letters" style:font-family={family}>Aa</span>
      <Icon name="chevronDown" size={10} />
    </Button>
  {/snippet}
  <FontControl {value} {onchange} {onpreview} />
</Popup>

<style>
  .letters {
    font-size: 13px;
    line-height: 20px;
  }

  :global(.font-popup) {
    width: 180px;
    padding: 6px 8px;
  }
</style>
