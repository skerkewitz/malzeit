<script lang="ts">
  // Scale… of the More menu (move-and-resize spec, "Scale by a percentage"): a percentage that the board shows while it is
  // typed, and that Enter or the button makes a change. Escape and a press elsewhere close it and leave the objects as they are.
  import { onMount } from "svelte";
  import { MAX_SCALE, MIN_SCALE, type Engine } from "../engine";
  import Button from "./Button.svelte";
  import type { Size } from "./placement";
  import { coversPage } from "./Popup.svelte";
  import { goSteps, leave } from "./typedField";

  let {
    engine,
    ids,
    x,
    y,
    size = $bindable(),
    onclose,
  }: {
    engine: Engine;
    ids: string[];
    x: number;
    y: number;
    size: Size;
    onclose: () => void;
  } = $props();

  let panel: HTMLElement;
  let field: HTMLInputElement;

  onMount(() => {
    size = { w: panel.offsetWidth, h: panel.offsetHeight };
    field.focus({ preventScroll: true });
    field.select();
    return () => engine.previewScale(ids, null);
  });

  /** What is typed as a factor, or null while it is no number above 0. */
  const typed = (): number | null => (field.valueAsNumber > 0 ? field.valueAsNumber / 100 : null);

  function close(): void {
    leave(field);
    onclose();
  }

  function apply(): void {
    const by = typed();
    if (by !== null) engine.scale(ids, by);
    close();
  }

  function onKey(e: KeyboardEvent): void {
    // Keys are the field's.
    e.stopPropagation();
    if (e.shiftKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      goSteps(field, e.key === "ArrowUp" ? 10 : -10);
      return;
    }
    // Held down since it chose Scale… in the menu, Enter does nothing yet.
    if (e.key !== "Enter" || e.isComposing) return;
    e.preventDefault();
    if (!e.repeat) apply();
  }

  function escape(e: KeyboardEvent): void {
    if (e.key !== "Escape" || e.defaultPrevented || e.isComposing || coversPage()) return;
    e.preventDefault();
    e.stopPropagation();
    close();
  }

  function pressed(e: PointerEvent): void {
    if (!panel.contains(e.target as Node)) onclose();
  }
</script>

<svelte:window onkeydowncapture={escape} onpointerdowncapture={pressed} />

<div class="scale ui-panel" role="dialog" aria-label="Scale" style:left="{x}px" style:top="{y}px" bind:this={panel}>
  <input
    class="ui-field"
    type="number"
    inputmode="decimal"
    step="any"
    min={MIN_SCALE * 100}
    max={MAX_SCALE * 100}
    aria-label="Percent"
    value="100"
    bind:this={field}
    oninput={() => engine.previewScale(ids, typed())}
    onkeydown={onKey}
  />
  <span>%</span>
  <Button class="ui-text-btn" tip={{ label: "Scale", key: "Enter", detail: "Line widths, text sizes and corners change too" }} text="Scale" onclick={apply} />
</div>

<style>
  .scale {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px;
  }

  input {
    width: 72px;
  }
</style>
