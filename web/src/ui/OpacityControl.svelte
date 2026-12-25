<script lang="ts">
  // The opacity of the selection as a whole (inspector spec, "Opacity in the inspector"): a slider and a field in
  // percent. While the slider is dragged the objects show it; letting go makes it one change, and so does the end of a
  // burst of keys.
  import { untrack } from "svelte";
  import { burstOf } from "./burst";
  import { keepFocus } from "./keepFocus";
  import { tooltip } from "./tooltip.svelte";
  import { numberField } from "./typedField";

  let {
    ids,
    value,
    onopacity,
    onpreview,
  }: {
    /** The objects it is for; others get a control of their own. */
    ids: string[];
    /** From 0 to 1, null when what is selected differs. */
    value: number | null;
    onopacity: (value: number, ids: string[]) => void;
    /** Shows an opacity that is no change yet; null ends that. */
    onpreview: (value: number | null, ids: string[]) => void;
  } = $props();

  /** The room at both ends of the track, so that the knob stays on it. */
  const INSET = 6;
  /** What ends late goes to these, also when others are selected by then. */
  const mine = untrack(() => ids);

  /** The opacity in percent while the slider shows one that is no change yet. */
  let draft: number | null = $state(null);
  const burst = burstOf(() => end());
  let pointer: number | null = null;
  let track: HTMLElement | undefined = $state();
  /** With one digit after the point, as groups that were ungrouped can leave one. */
  let settled = $derived(value === null ? null : Math.round(value * 1000) / 10);
  let percent = $derived(draft ?? settled);

  const clamp = (p: number) => Math.min(100, Math.max(0, p));

  /** Shows `next` percent before it is a change. */
  function preview(next: number): void {
    draft = next;
    onpreview(next / 100, mine);
  }

  /** Ends what is shown, and makes it one change unless it is `given` up. */
  function end(given = false): void {
    burst.stop();
    const next = draft;
    pointer = draft = null;
    if (next === null) return;
    onpreview(null, mine);
    if (!given) change(next);
  }

  function change(next: number): void {
    if (clamp(next) !== settled) onopacity(clamp(next) / 100, mine);
  }

  /** An opacity typed into the field, after what the slider still shows. */
  function typed(next: number): void {
    end();
    change(next);
  }

  /** Shows an opacity that is being typed, on the slider too, after what the slider still shows. */
  function typing(next: number | null): void {
    if (burst.waiting()) end();
    if (next === null) end(true);
    else preview(clamp(next));
  }

  function show(e: PointerEvent): void {
    const { left, width } = track!.getBoundingClientRect();
    preview(Math.round(clamp(((e.clientX - left - INSET) / Math.max(1, width - 2 * INSET)) * 100)));
  }

  function down(e: PointerEvent): void {
    if (e.button !== 0) return;
    e.preventDefault();
    track!.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    show(e);
  }

  function up(): void {
    if (pointer !== null) end();
  }

  /** Escape gives the drag up (giving-up spec). */
  function giveUp(e: KeyboardEvent): void {
    if (pointer === null || e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    end(true);
  }

  function key(e: KeyboardEvent): void {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (by === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    if (pointer !== null) return;
    preview(clamp(Math.round(percent ?? 100) + by * (e.shiftKey ? 10 : 1)));
    burst.wait();
  }

  // The control can go away during a drag, as when someone deletes what is selected; a burst of keys still counts.
  $effect(() => () => end(pointer !== null));
</script>

<!-- A press ends a burst before the board sees it, which takes no change during a drag. -->
<svelte:window onkeydowncapture={giveUp} onpointerdowncapture={burst.settle} />

<div class="opacity">
  <span class="ui-key">Opacity</span>
  <div
    bind:this={track}
    class="track ui-checked"
    role="slider"
    tabindex="0"
    aria-label="Opacity"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={percent ?? undefined}
    aria-valuetext={percent === null ? "Mixed" : `${percent}%`}
    {@attach tooltip(() => ({ label: "Opacity", detail: "Of the object or group as a whole" }))}
    onmousedown={keepFocus}
    onpointerdown={down}
    onpointermove={(e) => pointer !== null && show(e)}
    onpointerup={up}
    onpointercancel={up}
    onkeydown={key}
  >
    {#if percent !== null}<span class="knob" style:left="calc({INSET}px + (100% - {2 * INSET}px) * {percent / 100})"></span>{/if}
  </div>
  <input
    class="ui-field"
    type="number"
    inputmode="decimal"
    min="0"
    max="100"
    aria-label="Opacity in percent"
    placeholder={percent === null ? "Mixed" : ""}
    {@attach numberField({ shown: () => String(percent ?? ""), take: typed, preview: typing })}
  /><span class="ui-key">%</span>
</div>

<style>
  .opacity {
    display: grid;
    grid-template-columns: 58px 1fr 46px 12px;
    align-items: center;
    gap: 6px;
    padding: 0 12px 8px;
  }

  .track {
    --ui-through: linear-gradient(to right, transparent, var(--ui-text-2));
    position: relative;
    height: 12px;
    border-radius: 6px;
    cursor: pointer;
    touch-action: none;
  }

  .track:focus-visible {
    outline: 2px solid var(--ui-accent);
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
    pointer-events: none;
  }

  /* No number arrows, as in the field of the width. */
  input {
    appearance: textfield;
  }

  input::-webkit-inner-spin-button {
    appearance: none;
    margin: 0;
  }
</style>
