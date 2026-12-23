<script lang="ts">
  // The text size in the quick bar: a button that shows the size and opens its control below it. The
  // control stays open for more than one try, as that of WidthMenu.svelte does.
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import Popup from "./Popup.svelte";
  import { shownSize } from "./styleLists";
  import TextSizeControl from "./TextSizeControl.svelte";

  let { value, onsize }: { value: number | null; onsize: (value: number) => void } = $props();
</script>

<Popup label="Size of the text" role="dialog" panelClass="ui-panel text-size-popup">
  {#snippet button(opener)}
    <Button {...opener} class="ui-icon-btn ui-small menu-btn" tip={{ label: "Text size", detail: shownSize(value) || "Mixed" }} name="Text size">
      <span class="ui-label">{shownSize(value) || "Aa"}</span>
      <Icon name="chevronDown" size={10} />
    </Button>
  {/snippet}
  <TextSizeControl {value} {onsize} />
</Popup>

<style>
  :global(.text-size-popup) {
    width: 210px;
    padding: 6px 8px;
  }
</style>
