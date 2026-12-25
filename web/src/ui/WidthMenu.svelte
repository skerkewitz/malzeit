<script lang="ts">
  // The width in the quick bar and the tool option bar of the pen and the highlighter: a button that shows the width as a line and
  // opens the width control below it (ui-philosophy, "a choice of one value out of a few"). The
  // control stays open for more than one try; Escape or a press elsewhere closes it.
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import { MARK_WIDTHS } from "../engine";
  import Popup from "./Popup.svelte";
  import WidthControl from "./WidthControl.svelte";

  let {
    ids,
    marks = false,
    value,
    onwidth,
    onpreview,
  }: {
    /** The objects it is for; left out for the next ones of a tool. */
    ids?: string[] | undefined;
    /** Whether it is for strokes of the highlighter alone, which have widths of their own. */
    marks?: boolean;
    value: number | null;
    onwidth: (value: number, ids?: string[]) => void;
    onpreview: (value: number | null, ids?: string[]) => void;
  } = $props();

  /** The most that leaves some room in the button, in pixels. */
  const MOST = 20;

  /** How thick the line on the button is: near the width for lines. Marks are wider than the button is high, so theirs goes by the
   * ratio, from 4 pixels at the first stop to 18 at the last, which tells all of them apart. */
  let thickness = $derived.by(() => {
    if (!marks) return Math.min(8, Math.max(1, (value ?? 3) * 0.75));
    const [first, last] = [MARK_WIDTHS.stops[0], MARK_WIDTHS.stops.at(-1)!];
    return Math.min(MOST, Math.max(1, 4 + (14 * Math.log((value ?? MARK_WIDTHS.usual) / first)) / Math.log(last / first)));
  });
</script>

<Popup label="Line width" role="dialog" panelClass="ui-panel width-popup">
  {#snippet button(opener)}
    <Button {...opener} class="ui-icon-btn ui-small menu-btn" tip={{ label: "Width", detail: value === null ? "Mixed" : String(value) }}>
      <span class="line" style:height="{thickness}px"></span>
      <Icon name="chevronDown" size={10} />
    </Button>
  {/snippet}
  <WidthControl {ids} {marks} {value} {onwidth} {onpreview} />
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
