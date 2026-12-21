<script lang="ts">
  // The width in the quick bar and the pen's row: a button that shows the width as a line and
  // opens the width control below it (ui-philosophy, "a choice of one value out of a few"). The
  // control stays open for more than one try; Escape or a press elsewhere closes it.
  import Icon from "./Icon.svelte";
  import { tooltip } from "./tooltip";
  import WidthControl from "./WidthControl.svelte";

  let {
    value,
    onwidth,
    onpreview,
  }: {
    value: number | null;
    onwidth: (value: number) => void;
    onpreview: (value: number | null) => void;
  } = $props();

  let open = $state(false);
  let root: HTMLElement | undefined = $state();

  function onWindowDown(e: PointerEvent): void {
    if (open && root && !root.contains(e.target as Node)) open = false;
  }

  function onWindowKey(e: KeyboardEvent): void {
    if (!open || e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    open = false;
  }

  const keepFocus = (e: MouseEvent) => e.preventDefault();
</script>

<svelte:window onpointerdowncapture={onWindowDown} onkeydowncapture={onWindowKey} />

<span class="menu-root" bind:this={root}>
  <button
    type="button"
    class="ui-icon-btn ui-small menu-btn"
    use:tooltip={{ label: "Width", detail: value === null ? "Mixed" : String(value) }}
    aria-label="Width"
    aria-haspopup="dialog"
    aria-expanded={open}
    onmousedown={keepFocus}
    onclick={() => (open = !open)}
  >
    <span class="line" style:height="{Math.min(8, Math.max(1, (value ?? 3) * 0.75))}px"></span>
    <Icon name="chevronDown" size={10} />
  </button>
  {#if open}
    <div class="popup ui-panel" role="dialog" aria-label="Line width">
      <WidthControl {value} {onwidth} {onpreview} />
    </div>
  {/if}
</span>

<style>
  .menu-root {
    position: relative;
    display: inline-flex;
  }

  .line {
    width: 16px;
    border-radius: 4px;
    background: currentColor;
  }

  .popup {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 5;
    width: 210px;
    padding: 6px 8px;
  }
</style>
