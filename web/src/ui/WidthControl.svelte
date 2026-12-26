<script lang="ts">
  // The width of lines and shapes (drawing-style spec, "Line widths"): a track with the stops
  // of LINE_WIDTHS, or of MARK_WIDTHS for the highlighter, thin on the left and thick on the right, and a field for the exact width. A
  // click or a drag picks the nearest stop, and the wheel and the arrow keys go a stop at a time. As for
  // every step (keyboard-shortcuts spec, "Shift and Ctrl change a step"), Shift makes it larger, two stops,
  // which is about twice the width, and Ctrl goes by 0.1 without the stops. While the track is dragged the objects
  // show the width (`onpreview`); the drag, a burst of the wheel or keys, or a typed width is one
  // change (`onwidth`), for the objects that showed it.
  import { burstOf } from "./burst";
  import { heldBy, LINE_WIDTHS, MARK_WIDTHS, MIN_WIDTH, NONE_HELD, type Held } from "../engine";
  import { keepFocus } from "./keepFocus";
  import { keyLabel } from "./keys";
  import { tooltip } from "./tooltip.svelte";
  import { numberField } from "./typedField";

  let {
    ids,
    marks = false,
    value,
    onwidth,
    onpreview = () => {},
    zero,
    mixed = "",
  }: {
    /** The objects it is for; left out for the next ones of a tool. */
    ids?: string[] | undefined;
    /** Whether it is for strokes of the highlighter alone, which have widths of their own. */
    marks?: boolean;
    /** The width the objects share, null when they differ. */
    value: number | null;
    onwidth: (value: number, ids?: string[]) => void;
    onpreview?: (value: number | null, ids?: string[]) => void;
    /** What a typed 0 does and shows, where it is not the smallest width (inspector spec, "A width of 0"). */
    zero?: { onpick: (ids?: string[]) => void; onpreview: (ids?: string[]) => void } | undefined;
    /** What the empty field says while the widths differ, or while there is none. */
    mixed?: string;
  } = $props();

  let { stops, most, usual } = $derived(marks ? MARK_WIDTHS : LINE_WIDTHS);
  let last = $derived(stops.length - 1);

  /** The width while the user is changing it, before it is a change on the board. */
  let draft: number | null = $state(null);
  /** Whether there is a draft. Not state: while the control goes away, state still gives what it was before. */
  let open = false;
  /** The width before the first one shown: `value` follows what is shown. */
  let before: number | null = null;
  /** What shows the draft and gets it, also when others are selected by then. */
  let mine: string[] | undefined;
  let dragging = false;
  /** Where the pointer is on the track during a drag. */
  let at = 0;
  const burst = burstOf(() => commit());
  let track: HTMLElement | undefined = $state();
  let shown = $derived(draft ?? value);

  const clamp = (w: number) => Math.min(most, Math.max(MIN_WIDTH, Math.round(w * 10) / 10));

  /** Where `w` lies on the track, from 0 to 1: on a stop, or between two after their ratio. */
  function positionOf(w: number): number {
    if (w <= stops[0]) return 0;
    if (w >= stops[last]) return 1;
    const i = stops.findIndex((s) => s >= w);
    const [a, b] = [stops[i - 1], stops[i]];
    return (i - 1 + Math.log(w / a) / Math.log(b / a)) / last;
  }

  /** The width at `p` on the track: the nearest stop, with Shift the nearest of every second one and the
   * last, or with Ctrl the width there. */
  function widthAt(p: number, held: Held): number {
    const x = Math.min(1, Math.max(0, p)) * last;
    if (!held.ctrl) {
      const picked = stops.map((_, i) => i).filter((i) => !held.shift || i % 2 === 0 || i === last);
      return stops[picked.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a))];
    }
    const i = Math.min(last - 1, Math.floor(x));
    const [a, b] = [stops[i], stops[i + 1]];
    return clamp(a * Math.pow(b / a, x - i));
  }

  /** The next stop from `w` towards `dir`, or `w` where none is left. */
  function nextStop(w: number, dir: 1 | -1): number {
    const next = dir > 0 ? stops.find((s) => s > w + 1e-9) : [...stops].reverse().find((s) => s < w - 1e-9);
    return next ?? w;
  }

  /** The width one step from `w` towards `dir`: the next stop, with Shift the one after it, or with Ctrl 0.1 further. */
  function step(w: number, dir: 1 | -1, held: Held): number {
    if (held.ctrl) return clamp(w + dir * 0.1);
    const next = nextStop(w, dir);
    return held.shift ? nextStop(next, dir) : next;
  }

  function show(w: number): void {
    if (draft === null) [before, mine] = [value, ids];
    draft = w;
    open = true;
    onpreview(w, mine);
  }

  /** Makes what was shown one change. */
  function commit(): void {
    burst.stop();
    const w = draft;
    if (!open || w === null) return;
    draft = null;
    open = false;
    if (w === before) onpreview(null, mine);
    else onwidth(w, mine);
  }

  /** Shows `w` and makes it a change once the burst it belongs to is over. */
  function nudge(w: number): void {
    show(w);
    burst.wait();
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
    show(widthAt(at, heldBy(e)));
  }

  const directionOf = (key: string) => (key === "ArrowRight" || key === "ArrowUp" ? 1 : key === "ArrowLeft" || key === "ArrowDown" ? -1 : 0);

  /** Any other key than those of the burst ends it before it does something, such as pick another tool. */
  function pressed(e: KeyboardEvent): void {
    heldKey(e);
    if (!["Shift", "Control", "Meta", "Alt"].includes(e.key) && !(e.target === track && directionOf(e.key))) burst.settle();
  }

  /** Shift and Ctrl take effect in a drag without a move of the pointer, as on the board. */
  function heldKey(e: KeyboardEvent): void {
    if (dragging && (e.key === "Shift" || e.key === "Control" || e.key === "Meta")) show(widthAt(at, heldBy(e)));
  }

  /** The window lost the focus, and will not hear a key come up. */
  function left(): void {
    if (dragging) show(widthAt(at, NONE_HELD));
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
    nudge(step(shown ?? usual, d < 0 ? 1 : -1, heldBy(e)));
  }

  /** Beside the track the wheel is the page's, but with Ctrl it would zoom it, a finger's width off the track. */
  function wheelBeside(e: WheelEvent): void {
    if (!heldBy(e).ctrl) return;
    e.preventDefault();
    e.stopPropagation();
  }

  function key(e: KeyboardEvent): void {
    const dir = directionOf(e.key);
    if (dir === 0) return;
    e.preventDefault();
    e.stopPropagation();
    nudge(step(shown ?? usual, dir, heldBy(e)));
  }

  /** A width typed into the field, kept between the limits, after what the track still shows. */
  function typed(w: number): void {
    commit();
    if (zero && w === 0) zero.onpick(ids);
    else onwidth(clamp(w), ids);
  }

  /** Shows a width that is being typed, on the track too, after what the track still shows. */
  function typing(w: number | null): void {
    burst.settle();
    if (w === 0 && zero) {
      drop();
      zero.onpreview(ids);
    } else if (w !== null) show(clamp(w));
    else {
      drop();
      onpreview(null, ids);
    }
  }

  function drop(): void {
    draft = null;
    open = false;
  }

  // What is shown and not yet a change becomes one when the control goes away.
  $effect(() => () => commit());
</script>

<!-- A press ends a burst before the board sees it, which takes no change during a drag. -->
<svelte:window onpointerdowncapture={burst.settle} onkeydowncapture={pressed} onkeyupcapture={heldKey} onblur={left} />

<div class="width" onwheel={wheelBeside}>
  <div
    bind:this={track}
    class="track"
    role="slider"
    tabindex="0"
    aria-label="Width"
    aria-valuemin={MIN_WIDTH}
    aria-valuemax={most}
    aria-valuenow={shown ?? undefined}
    aria-valuetext={shown === null ? mixed || "Mixed" : String(shown)}
    {@attach tooltip(() => ({ label: "Width", detail: `${keyLabel("Shift")} for two stops at a time, ${keyLabel("Ctrl")} for steps of 0.1` }))}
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
    {#each stops as s, i (s)}
      <span class="stop" style:left="calc(8px + (100% - 16px) * {i / last})"></span>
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
    placeholder={shown === null ? mixed : ""}
    min={MIN_WIDTH}
    max={most}
    step="0.1"
    {@attach numberField({ shown: () => String(shown ?? ""), take: typed, preview: typing })}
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
     value off. The track beside the field and the arrow keys in it change the width in steps. Wide enough for 199.9 in the
     wider of the system fonts. */
  .number {
    width: 48px;
    padding: 0 5px;
    flex: none;
    appearance: textfield;
  }

  .number::-webkit-inner-spin-button {
    appearance: none;
    margin: 0;
  }
</style>
