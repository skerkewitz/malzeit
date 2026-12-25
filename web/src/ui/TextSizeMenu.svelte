<script lang="ts">
  // The text size in the quick bar: a button that shows the size and opens its control below it. The
  // control stays open for more than one try, as that of WidthMenu.svelte does.
  import { typing } from "./fieldValue.svelte";
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import Popup from "./Popup.svelte";
  import { shownSize } from "./styleLists";
  import TextSizeControl from "./TextSizeControl.svelte";

  let { value, onsize, onpreview }: { value: number | null; onsize: (value: number) => void; onpreview: (value: number | null) => void } = $props();

  /** The size on the button. While a number is typed it stays, as another width of the button would move the bar. */
  let before = "";
  let size = $derived.by(() => {
    const now = shownSize(value);
    return typing.number ? before : (before = now);
  });
</script>

<Popup label="Size of the text" role="dialog" panelClass="ui-panel text-size-popup">
  {#snippet button(opener)}
    <Button {...opener} class="ui-icon-btn ui-small menu-btn" tip={{ label: "Text size", detail: size || "Mixed" }} name="Text size">
      <span class="ui-label">{size || "Aa"}</span>
      <Icon name="chevronDown" size={10} />
    </Button>
  {/snippet}
  <TextSizeControl {value} {onsize} {onpreview} />
</Popup>

<style>
  :global(.text-size-popup) {
    width: 210px;
    padding: 6px 8px;
  }
</style>
