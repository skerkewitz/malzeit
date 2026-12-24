<script lang="ts">
  // The width of lines and shapes (drawing-style spec, "Line widths"): a track with the ten stops
  // of WIDTH_STOPS, thin on the left and thick on the right, and a field for the exact width. A
  // click or a drag picks the nearest stop, with Shift any width in steps of 0.1; the wheel and
  // the arrow keys go a stop at a time, with Shift 0.1. While the track is dragged the objects
  // show the width (`onpreview`); the drag, a burst of the wheel or keys, or a typed width is one
  // change (`onwidth`).
  import { MAX_WIDTH, MIN_WIDTH, WIDTH_STOPS } from "../engine";
  import { keepFocus } from "./keepFocus";
  import { tooltip } from "./tooltip.svelte";

  let {
    value,
    onwidth,
    onpreview = () => {},
  }: {
    /** The width the objects share, null when they differ. */
    value: number | null;
    onwidth: (value: number) => void;
    onpreview?: (value: number | null) => void;
  } = $props();

  const LAST = WIDTH_STOPS.length - 1;
  /** How long a burst of the wheel or of keys waits for more before it is one change. */
  const BURST_MS = 400;

  /** The width while the user is changing it, before it is a change on the board. */
  let draft: number | null = $state(null);
  /** The width before the first one shown: `value` follows what is shown. */
  let before: number | null = null;
  let dragging = false;
  /** Where the pointer is on the track during a drag. */
  let at = 0;
  let burst: ReturnType<typeof setTimeout> | undefined;
  let track: HTMLElement | undefined = $state();
  let shown = $derived(draft ?? value);

  const clamp = (w: number) => Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(w * 10) / 10));

  /** Where `w` lies on the track, from 0 to 1: on a stop, or between two after their ratio. */
  function positionOf(w: number): number {
    if (w <= WIDTH_STOPS[0]) return 0;
    if (w >= WIDTH_STOPS[LAST]) return 1;
    const i = WIDTH_STOPS.findIndex((s) => s >= w);
    const [a, b] = [WIDTH_STOPS[i - 1], WIDTH_STOPS[i]];
    return (i - 1 + Math.log(w / a) / Math.log(b / a)) / LAST;
  }

  /** The width at `p` on the track: the nearest stop, or with `free` the width there. */
  function widthAt(p: number, free: boolean): number {
    const x = Math.min(1, Math.max(0, p)) * LAST;
    if (!free) return WIDTH_STOPS[Math.round(x)];
    const i = Math.min(LAST - 1, Math.floor(x));
    const [a, b] = [WIDTH_STOPS[i], WIDTH_STOPS[i + 1]];
    return clamp(a * Math.pow(b / a, x - i));
  }

  /** The next width from `w` towards `dir`: the next stop, or with `fine` 0.1 further. */
  function step(w: number, dir: 1 | -1, fine: boolean): number {
    if (fine) return clamp(w + dir * 0.1);
    const next = dir > 0 ? WIDTH_STOPS.find((s) => s > w + 1e-9) : [...WIDTH_STOPS].reverse().find((s) => s < w - 1e-9);
    return next ?? (dir > 0 ? WIDTH_STOPS[LAST] : WIDTH_STOPS[0]);
  }

  function show(w: number): void {
    if (draft === null) before = value;
    draft = w;
    onpreview(w);
  }

  /** Makes what was shown one change. */
  function commit(): void {
    clearTimeout(burst);
    burst = undefined;
    const w = draft;
    draft = null;
    if (w === null) return;
    if (w === before) onpreview(null);
    else onwidth(w);
  }

  /** Shows `w` and makes it a change once the burst it belongs to is over. */
  function nudge(w: number): void {
    show(w);
    clearTimeout(burst);
    burst = setTimeout(commit, BURST_MS);
  }

  function pointAt(e: PointerEvent): number {
    const r = track!.getBoundingClientRect();
    const inset = 8;
    return (e.clientX - r.left - inset) / Math.max(1, r.width - 2 * inset);
  }

  function down(e: PointerEvent): void {
    if (e.button !== 0) return;
    e.preventDefault();
    track!.setPointerCapture(e.pointerId);
    dragging = true;
    move(e);
  }

  function move(e: PointerEvent): void {
    if (!dragging) return;
    at = pointAt(e);
    show(widthAt(at, e.shiftKey));
  }

  /** Shift takes effect in a drag without a move of the pointer, as on the board. */
  function shiftKey(e: KeyboardEvent): void {
    if (dragging && e.key === "Shift") show(widthAt(at, e.shiftKey));
  }

  /** The window lost the focus, and will not hear a key come up. */
  function left(): void {
    if (dragging) show(widthAt(at, false));
  }

  function up(): void {
    if (!dragging) return;
    dragging = false;
    commit();
  }

  function wheel(e: WheelEvent): void {
    // Shift turns the wheel sideways in some browsers.
    const d = e.deltaY || e.deltaX;
    e.preventDefault();
    e.stopPropagation();
    if (d === 0) return;
    nudge(step(shown ?? 3, d < 0 ? 1 : -1, e.shiftKey));
  }

  function key(e: KeyboardEvent): void {
    const dir = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (dir === 0) return;
    e.preventDefault();
    e.stopPropagation();
    nudge(step(shown ?? 3, dir, e.shiftKey));
  }

  /** A width typed into the field, kept between the limits; nothing for an empty field. */
  function typed(field: HTMLInputElement): void {
    const w = Number(field.value);
    if (field.value.trim() === "" || !Number.isFinite(w)) {
      field.value = value === null ? "" : String(value);
      return;
    }
    field.value = String(clamp(w));
    draft = clamp(w);
    commit();
  }

  // What is shown and not yet a change becomes one when the control goes away.
  $effect(() => () => {
    if (burst !== undefined || dragging) commit();
  });
</script>

<svelte:window onkeydowncapture={shiftKey} onkeyupcapture={shiftKey} onblur={left} />

<div class="width">
  <div
    bind:this={track}
    class="track"
    role="slider"
    tabindex="0"
    aria-label="Width"
    aria-valuemin={MIN_WIDTH}
    aria-valuemax={MAX_WIDTH}
    aria-valuenow={shown ?? undefined}
    aria-valuetext={shown === null ? "Mixed" : String(shown)}
    {@attach tooltip(() => ({ label: "Width", detail: "Shift for steps of 0.1" }))}
    onmousedown={keepFocus}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    onwheel={wheel}
    onkeydown={key}
  >
    <svg viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true">
      <polygon points="0,8.5 100,2 100,14 0,7.5" />
    </svg>
    {#each WIDTH_STOPS as s, i (s)}
      <span class="stop" style:left="calc(8px + (100% - 16px) * {i / LAST})"></span>
    {/each}
    {#if shown !== null}
      <span class="knob" style:left="calc(8px + (100% - 16px) * {positionOf(shown)})"></span>
    {/if}
  </div>
  <input
    class="ui-field number"
    type="number"
    inputmode="decimal"
    aria-label="Exact width"
    min={MIN_WIDTH}
    max={MAX_WIDTH}
    step="0.1"
    value={shown ?? ""}
    onchange={(e) => typed(e.currentTarget)}
    onkeydown={(e) => {
      // Keys are the field's; Enter takes the width and gives the keys back to the board.
      e.stopPropagation();
      if (e.key === "Enter") e.currentTarget.blur();
    }}
  />
</div>

<style>
  .width {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .track {
    position: relative;
    flex: 1;
    min-width: 0;
    height: 24px;
    border-radius: var(--ui-radius);
    cursor: pointer;
    touch-action: none;
  }

  .track:focus-visible {
    outline: 2px solid var(--ui-accent);
  }

  svg {
    position: absolute;
    top: 4px;
    left: 8px;
    width: calc(100% - 16px);
    height: 16px;
  }

  polygon {
    fill: var(--ui-text-3);
  }

  .stop {
    position: absolute;
    top: 50%;
    width: 2px;
    height: 2px;
    margin: -1px 0 0 -1px;
    border-radius: 50%;
    background: var(--ui-surface);
  }

  .knob {
    position: absolute;
    top: 50%;
    width: 12px;
    height: 12px;
    margin: -7px 0 0 -7px;
    border: 1px solid var(--ui-accent);
    border-radius: 50%;
    background: var(--ui-surface);
    box-shadow: var(--ui-raise);
  }

  /* No number arrows: Chromium keeps 15 pixels for them even while they are hidden, which cut the
     value off. The track beside the field and the arrow keys in it change the width in steps. */
  .number {
    width: 46px;
    flex: none;
    appearance: textfield;
  }

  .number::-webkit-inner-spin-button {
    appearance: none;
    margin: 0;
  }
</style>
