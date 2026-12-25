<script lang="ts">
  // Any colour (drawing-style spec, "The colour picker"): a wheel for the hue and saturation, a
  // slider for the brightness and one for the opacity, and fields for hex, RGB and HSL, which all
  // follow each other. `onpick` gets each colour on the way. A press on the wheel or a slider leaves
  // the focus in a text being written; otherwise it takes it, for the arrow keys. The inspector has it `short`: without
  // RGB and HSL, and with a field for the brightness.
  import { untrack } from "svelte";
  import { channelsOf, opacityOf, opaque, withOpacity } from "../engine";
  import Button from "./Button.svelte";
  import Loupe, { loupePixels } from "./Loupe.svelte";
  import { hexOfRgb, hslOfRgb, hsvOfRgb, rgbOfHsl, rgbOfHsv, typedColor, type Triple } from "./colorModels";
  import { copyText } from "./copy";
  import { leave } from "./typedField";
  import { tooltip } from "./tooltip.svelte";

  let {
    value,
    opacity = true,
    short = false,
    mixed = false,
    onpick,
    onend = () => {},
  }: {
    value: string;
    opacity?: boolean;
    short?: boolean;
    /** The objects have different colours, so `value` is only where the picker starts. */
    mixed?: boolean;
    onpick: (color: string) => void;
    /** A colour was let go, or, `soon`, more keys can follow. */
    onend?: (soon: boolean) => void;
  } = $props();

  // The wheel's own values: a colour on the board has no hue once it is grey.
  let hsv: Triple = $state.raw(untrack(() => hsvOfRgb(channelsOf(value))));
  let alpha = $state(untrack(() => opacityOf(value)));
  /** What is being typed into the hex field, which is not tidied up before it is left. */
  let typing: string | null = $state(null);
  let copied = $state(false);
  const pixels = loupePixels();
  /** The loupe is over the board. */
  let looking = $state(false);
  let hexField: HTMLInputElement | undefined = $state();

  let rgb = $derived(rgbOfHsv(hsv));
  let hex = $derived(hexOfRgb(rgb));
  let own = $derived(mixed ? "" : hex);
  let hsl = $derived(hslOfRgb(rgb, hsv[0]));
  let percent = $derived(Math.round(alpha * 100));
  let brightness = $derived(Math.round(hsv[2] * 100));
  let full = $derived(hexOfRgb(rgbOfHsv([hsv[0], hsv[1], 1])));

  // Another colour from outside, such as one of the few beside the picker or an undo.
  $effect(() => {
    const next = value;
    untrack(() => {
      if (next === withOpacity(hex, alpha)) return;
      hsv = hsvOfRgb(channelsOf(next), hsv);
      alpha = opacityOf(next);
    });
  });

  const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n));

  function pick(next: Triple, nextAlpha = alpha): void {
    hsv = next;
    alpha = nextAlpha;
    copied = false;
    onpick(withOpacity(hexOfRgb(rgbOfHsv(next)), nextAlpha));
  }

  const pickRgb = (next: Triple, nextAlpha = alpha) => pick(hsvOfRgb(next, hsv), nextAlpha);

  /** The hue is the angle from the top, clockwise, the saturation the way from the middle. */
  function onWheel(x: number, y: number): void {
    const [dx, dy] = [2 * x - 1, 2 * y - 1];
    const s = Math.min(1, Math.hypot(dx, dy));
    pick([s === 0 ? hsv[0] : ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360, s, hsv[2]]);
  }

  let knob = $derived.by(() => {
    const angle = (hsv[0] * Math.PI) / 180;
    return { x: 50 + 50 * hsv[1] * Math.sin(angle), y: 50 - 50 * hsv[1] * Math.cos(angle) };
  });

  /** Follows a press on a control with where it is in it, from 0 to 1 each way. */
  function drag(set: (x: number, y: number) => void) {
    const at = (e: PointerEvent & { currentTarget: HTMLElement }) => {
      const r = e.currentTarget.getBoundingClientRect();
      set((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    };
    return {
      onmousedown: (e: MouseEvent) => {
        if (document.activeElement instanceof HTMLTextAreaElement) e.preventDefault();
      },
      onpointerdown: (e: PointerEvent & { currentTarget: HTMLElement }) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        at(e);
      },
      onpointermove: (e: PointerEvent & { currentTarget: HTMLElement }) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) at(e);
      },
      onpointerup: () => onend(false),
      onpointercancel: () => onend(false),
    };
  }

  /** The arrow keys on a control: `set` gets the steps to the right and up, ten with Shift. */
  function arrows(set: (right: number, up: number) => void) {
    return (e: KeyboardEvent) => {
      const step = e.shiftKey ? 10 : 1;
      const right = e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0;
      const up = e.key === "ArrowUp" ? step : e.key === "ArrowDown" ? -step : 0;
      if (!right && !up) return;
      e.preventDefault();
      set(right, up);
      onend(true);
    };
  }

  const setBrightness = (v: number) => pick([hsv[0], hsv[1], clamp(v, 1)]);
  const setAlpha = (a: number) => pick(hsv, Math.round(clamp(a, 1) * 100) / 100);

  function typedHex(text: string): void {
    typing = text;
    const color = typedColor(text);
    if (color) pickRgb(channelsOf(color), opacity && color !== opaque(color) ? opacityOf(color) : alpha);
  }

  /** The number typed into `field`, or null for none, which shows `now` again. */
  function numberIn(field: HTMLInputElement, now: number, max: number): number | null {
    const n = Number(field.value);
    const next = field.value.trim() === "" || !Number.isFinite(n) ? null : clamp(Math.round(n), max);
    field.value = String(next ?? now);
    return next;
  }

  function typedPart(model: "rgb" | "hsl", i: number, field: HTMLInputElement): void {
    const now = model === "rgb" ? rgb : hsl;
    const n = numberIn(field, now[i], model === "rgb" ? 255 : i === 0 ? 360 : 100);
    if (n === null || n === now[i]) return;
    const next = now.map((v, j) => (j === i ? n : v)) as Triple;
    if (model === "rgb") pickRgb(next);
    else pick(hsvOfRgb(rgbOfHsl(next), [next[0] % 360, hsv[1], 0]));
  }

  function typedBrightness(field: HTMLInputElement): void {
    const n = numberIn(field, brightness, 100);
    if (n === null || n === brightness) return;
    setBrightness(n / 100);
    onend(false);
  }

  function typedOpacity(field: HTMLInputElement): void {
    const n = numberIn(field, percent, 100);
    if (n === null || n === percent) return;
    setAlpha(n / 100);
    onend(false);
  }

  async function copy(): Promise<void> {
    if (!hexField) return;
    typing = null;
    hexField.value = hex;
    await copyText(hex, hexField);
    copied = true;
  }

  /** Keys here are the picker's and not the board's; Enter in a field takes what was typed. In the inspector the wheel and the sliders
   * leave the board all keys but their own, so that Ctrl+Z after a drag is undo. */
  function onKey(e: KeyboardEvent): void {
    if (!short || e.target instanceof HTMLInputElement || e.defaultPrevented) e.stopPropagation();
    if (!(e.target instanceof HTMLInputElement) || (e.key !== "Enter" && e.key !== "Escape")) return;
    if (!short) return void (e.key === "Enter" && e.target.blur());
    // As in the inspector's other fields: a number is dropped, and the keys go to the board.
    e.preventDefault();
    if (e.key === "Escape" && e.target !== hexField) e.target.value = String(e.target.dataset.now);
    leave(e.target);
  }

  const PARTS = { rgb: ["Red", "Green", "Blue"], hsl: ["Hue", "Saturation", "Lightness"] } as const;
</script>

{#snippet numbers(model: "rgb" | "hsl", values: Triple)}
  <div class="line" role="group" aria-label={model.toUpperCase()}>
    <span class="ui-key">{model.toUpperCase()}</span>
    {#each values as v, i (i)}
      <input class="ui-field" inputmode="numeric" aria-label={PARTS[model][i]} value={v} onchange={(e) => typedPart(model, i, e.currentTarget)} {@attach tooltip(() => ({ label: PARTS[model][i], detail: model === "rgb" ? "0 to 255" : i === 0 ? "0 to 360 degrees" : "0 to 100 percent" }))} />
    {/each}
  </div>
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="picker" onkeydown={onKey}>
  <div
    class="wheel"
    role="slider"
    tabindex="0"
    aria-label="Hue and saturation"
    aria-valuenow={Math.round(hsv[0])}
    aria-valuemin={0}
    aria-valuemax={360}
    aria-valuetext="Hue {Math.round(hsv[0])} degrees, saturation {Math.round(hsv[1] * 100)} percent"
    {...drag(onWheel)}
    onkeydown={arrows((right, up) => pick([(hsv[0] + right + 360) % 360, clamp(hsv[1] + up / 100, 1), hsv[2]]))}
  >
    <span class="dark" style:opacity={1 - hsv[2]}></span>
    <span class="knob" style:left="{knob.x}%" style:top="{knob.y}%" style:background={hex}></span>
  </div>
  <div class="part">
  <div
    class="slider"
    role="slider"
    tabindex="0"
    aria-label="Brightness"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={brightness}
    style:background="linear-gradient(to right, #000, {full})"
    {@attach tooltip(() => ({ label: "Brightness" }))}
    {...drag((x) => setBrightness(x))}
    onkeydown={arrows((right, up) => setBrightness(hsv[2] + (right + up) / 100))}
  >
    <span class="knob" style:left="{hsv[2] * 100}%" style:background={hex}></span>
  </div>
  {#if short}
    <input class="ui-field percent" inputmode="numeric" aria-label="Brightness in percent" value={brightness} data-now={brightness} onchange={(e) => typedBrightness(e.currentTarget)} /><span class="ui-key">%</span>
  {/if}
  </div>
  {#if opacity}
    <div class="part">
      <div
        class="slider ui-checked"
        role="slider"
        tabindex="0"
        aria-label="Opacity"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        style:--ui-through="linear-gradient(to right, {hex}00, {hex})"
        {@attach tooltip(() => ({ label: "Opacity" }))}
        {...drag((x) => setAlpha(x))}
        onkeydown={arrows((right, up) => setAlpha(alpha + (right + up) / 100))}
      >
        <span class="knob" style:left="{alpha * 100}%" style:background={hex}></span>
      </div>
      <input class="ui-field percent" inputmode="numeric" aria-label="Opacity in percent" value={percent} data-now={percent} onchange={(e) => typedOpacity(e.currentTarget)} /><span class="ui-key">%</span>
    </div>
  {/if}
  <div class="line hex">
    <span class="ui-key">Hex</span>
    <input
      class="ui-field"
      spellcheck="false"
      aria-label="Hex"
      bind:this={hexField}
      placeholder={mixed ? "Mixed" : ""}
      value={typing ?? own}
      oninput={(e) => typedHex(e.currentTarget.value)}
      onblur={(e) => {
        if (typing !== null) onend(false);
        typing = null;
        e.currentTarget.value = own;
      }}
      {@attach tooltip(() => ({ label: "Hex", detail: "Also takes #rgb and rgb(…)" }))}
    />
    <Button class="ui-icon-btn ui-small" tip={{ label: copied ? "Copied" : "Copy the hex value" }} name="Copy the hex value" icon={copied ? "check" : "copy"} iconSize={14} onclick={copy} />
    {#if pixels}
      <Button class="ui-icon-btn ui-small" tip={{ label: "Take a colour from the board" }} icon="pipette" iconSize={14} aria-pressed={looking} onclick={() => (looking = !looking)} />
    {/if}
  </div>
  {#if !short}
    {@render numbers("rgb", rgb)}
    {@render numbers("hsl", hsl)}
  {/if}
  {#if looking && pixels}
    <Loupe {pixels} onpick={(color) => (pickRgb(channelsOf(color)), onend(false))} onend={() => (looking = false)} />
  {/if}
</div>

<style>
  .picker {
    display: grid;
    gap: 6px;
  }

  .wheel {
    position: relative;
    justify-self: center;
    width: 120px;
    height: 120px;
    border-radius: 50%;
    background: radial-gradient(closest-side, #fff, transparent), conic-gradient(#f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
    cursor: crosshair;
    touch-action: none;
  }

  .dark {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: #000;
  }

  .slider {
    position: relative;
    height: 12px;
    margin: 0 6px;
    border-radius: 6px;
    box-shadow: var(--ui-edge);
    cursor: pointer;
    touch-action: none;
  }

  :is(.wheel, .slider):focus-visible {
    outline: 2px solid var(--ui-accent);
    outline-offset: 2px;
  }

  .knob {
    position: absolute;
    top: 50%;
    width: 14px;
    height: 14px;
    box-sizing: border-box;
    margin: -7px 0 0 -7px;
    border: 2px solid var(--ui-surface);
    border-radius: 50%;
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.35);
    pointer-events: none;
  }

  .part {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .part .slider {
    flex: 1;
  }

  .percent {
    width: 38px;
  }

  .line {
    display: grid;
    grid-template-columns: 28px repeat(3, minmax(0, 1fr));
    align-items: center;
    gap: 4px;
  }

  .line.hex {
    grid-template-columns: 28px minmax(0, 1fr) auto auto;
  }

  .hex :global(.ui-icon-btn[aria-pressed="true"]) {
    background: var(--ui-accent-soft);
    color: var(--ui-accent);
  }

  .hex input {
    font-family: var(--ui-mono);
  }

  .picker input {
    height: 24px;
    padding: 0 5px;
  }
</style>
