<script lang="ts" module>
  import { getContext, setContext } from "svelte";
  import type { Engine } from "../engine";

  /** The board's pixels around a place in the window, as Engine.pixelsAt gives them. */
  type Pixels = Engine["pixelsAt"];
  const KEY = Symbol("the board's pixels");
  export const provideLoupe = (pixels: Pixels): void => void setContext(KEY, pixels);
  /** Where a loupe can look; undefined on a page without a board. */
  export const loupePixels = (): Pixels | undefined => getContext(KEY);
</script>

<script lang="ts">
  // Takes a colour from the board (drawing-style spec, "The loupe"). It reads the board's own canvas:
  // the browser's EyeDropper needs a secure context, and only some have it. It lies over the whole
  // page, but inside the picker for the document, so a press in it is no press elsewhere, which
  // would close the picker. The wheel goes through to the board, to zoom in on what is small.
  let { pixels, onpick, onend }: { pixels: Pixels; onpick: (color: string) => void; onend: () => void } = $props();

  /** How many pixels show on each side of the one in the middle, and how large each is. */
  const REACH = 5;
  const CELL = 11;
  const SIZE = (2 * REACH + 1) * CELL;
  /** The room between the pointer and the glass. */
  const AWAY = 18;
  /** The room for the value below the glass. */
  const LABEL = 28;

  let layer: HTMLElement | undefined = $state();
  let glass: HTMLCanvasElement | undefined = $state();
  let at: { x: number; y: number } | null = $state.raw(null);
  let color: string | null = $state(null);

  /** Where the glass is: to the upper right of the pointer, or on the other side at the window's edge. */
  let spot = $derived.by(() => {
    if (!at) return null;
    const { x, y } = at;
    return {
      left: x + AWAY + SIZE > window.innerWidth ? x - AWAY - SIZE : x + AWAY,
      top: y - AWAY - SIZE - LABEL < 0 ? y + AWAY : y - AWAY - SIZE - LABEL,
    };
  });

  $effect(() => layer?.showPopover());

  /** The board's canvas at (x, y), or null where a control lies over it. */
  function boardAt(x: number, y: number): HTMLCanvasElement | null {
    const below = document.elementsFromPoint(x, y).find((e) => !layer?.contains(e));
    return below instanceof HTMLCanvasElement ? below : null;
  }

  function look(x: number, y: number): void {
    at = { x, y };
    const seen = boardAt(x, y) && pixels(x, y, REACH);
    color = null;
    if (!seen || !glass) return;
    glass.getContext("2d")!.putImageData(seen, 0, 0);
    const middle = 4 * (REACH * seen.width + REACH);
    color = `#${[0, 1, 2].map((i) => seen.data[middle + i].toString(16).padStart(2, "0")).join("")}`;
  }

  function release(e: PointerEvent): void {
    if (e.button !== 0) return;
    look(e.clientX, e.clientY);
    if (color) onpick(color);
    onend();
  }

  function wheel(e: WheelEvent): void {
    e.preventDefault();
    boardAt(e.clientX, e.clientY)?.dispatchEvent(new WheelEvent("wheel", e));
    // The board has drawn the new view with the next frame.
    requestAnimationFrame(() => requestAnimationFrame(() => layer && look(e.clientX, e.clientY)));
  }

  function escape(e: KeyboardEvent): void {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    onend();
  }
</script>

<svelte:window onkeydowncapture={escape} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class={["loupe", { off: at && !color }]}
  data-loupe
  popover="manual"
  bind:this={layer}
  onmousedown={(e) => e.preventDefault()}
  onpointermove={(e) => look(e.clientX, e.clientY)}
  onpointerup={release}
  onpointerleave={() => (at = color = null)}
  onwheel={wheel}
  oncontextmenu={(e) => {
    e.preventDefault();
    onend();
  }}
>
  <div class={["glass", { hidden: !color }]} style:left="{spot?.left}px" style:top="{spot?.top}px" style:width="{SIZE}px" style:--cell="{CELL}px" style:--middle="{REACH * CELL}px">
    <canvas width={2 * REACH + 1} height={2 * REACH + 1} style:height="{SIZE}px" bind:this={glass}></canvas>
    <span class="middle"></span>
    <output class="ui-panel" aria-label="Colour under the loupe">{color ?? ""}</output>
  </div>
</div>

<style>
  .loupe {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: crosshair;
    touch-action: none;
  }

  .off {
    cursor: not-allowed;
  }

  .glass {
    position: absolute;
    display: grid;
    gap: 4px;
    justify-items: center;
    pointer-events: none;
  }

  .hidden {
    visibility: hidden;
  }

  canvas {
    width: 100%;
    box-sizing: content-box;
    margin: -2px;
    border: 2px solid var(--ui-surface);
    border-radius: 50%;
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.35), 0 4px 12px rgba(0, 0, 0, 0.25);
    image-rendering: pixelated;
  }

  /* The pixel a click takes. */
  .middle {
    position: absolute;
    top: var(--middle);
    left: var(--middle);
    width: var(--cell);
    height: var(--cell);
    box-sizing: border-box;
    border: 1px solid #fff;
    outline: 1px solid #1e1e1e;
  }

  output {
    padding: 3px 8px;
    font-family: var(--ui-mono);
    line-height: 16px;
  }
</style>
