<script lang="ts">
  // The width in the quick bar and the tool option bar of the pen and the highlighter: a button that shows the width as a line and
  // opens the width control below it (ui-philosophy, "a choice of one value out of a few"). The
  // control stays open for more than one try; Escape or a press elsewhere closes it.
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import Popup from "./Popup.svelte";
  import WidthControl from "./WidthControl.svelte";

  let {
    ids,
    value,
    onwidth,
    onpreview,
  }: {
    /** The objects it is for; left out for the next ones of a tool. */
    ids?: string[] | undefined;
    value: number | null;
    onwidth: (value: number, ids?: string[]) => void;
    onpreview: (value: number | null, ids?: string[]) => void;
  } = $props();
</script>

<Popup label="Line width" role="dialog" panelClass="ui-panel width-popup">
  {#snippet button(opener)}
    <Button {...opener} class="ui-icon-btn ui-small menu-btn" tip={{ label: "Width", detail: value === null ? "Mixed" : String(value) }}>
      <span class="line" style:height="{Math.min(8, Math.max(1, (value ?? 3) * 0.75))}px"></span>
      <Icon name="chevronDown" size={10} />
    </Button>
  {/snippet}
  <WidthControl {ids} {value} {onwidth} {onpreview} />
</Popup>

<style>
  .line {
    width: 16px;
    border-radius: 4px;
    background: currentColor;
  }

  :global(.width-popup) {
    width: 210px;
    padding: 6px 8px;
  }
</style>
