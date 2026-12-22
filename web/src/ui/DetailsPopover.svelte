<script lang="ts" module>
  import type { EngineState as State, ImageInfo as Info } from "../engine";

  /** What a popover shows: an image's details or a frame's grids. */
  export type DetailsSubject = { kind: "image"; image: Info } | { kind: "frame"; frame: NonNullable<State["frame"]> };

  /** The subject of the popover for what `describe` says of one object, or null for none. */
  export function subjectOf(info: { image: Info | null; frame: State["frame"] }): DetailsSubject | null {
    if (info.image) return { kind: "image", image: info.image };
    return info.frame ? { kind: "frame", frame: info.frame } : null;
  }
</script>

<script lang="ts">
  // A popover of the quick bar for one object, moved by its grip and pinned to it: an image's
  // Details (images spec), its name and description, which can be edited, and its size, format,
  // file size and ID; or a frame's Grids (quick-bar spec, "Grids popover").
  import type { Engine } from "../engine";
  import FrameGrids from "./FrameGrids.svelte";
  import Icon from "./Icon.svelte";
  import { tooltip } from "./tooltip";
  import ImageFields from "./ImageFields.svelte";

  let {
    engine,
    subject,
    x,
    y,
    width,
    height = $bindable(0),
    pinned,
    flash = false,
    ongrab,
    onpin,
    onclose,
  }: {
    engine: Engine;
    subject: DetailsSubject;
    x: number;
    y: number;
    width: number;
    height?: number;
    pinned: boolean;
    /** Whether to highlight the popover for a moment, as when Details asks for it again. */
    flash?: boolean;
    ongrab: (e: PointerEvent) => void;
    onpin: () => void;
    onclose: () => void;
  } = $props();

  const keepFocus = (e: MouseEvent) => e.preventDefault();
  let isImage = $derived(subject.kind === "image");
  let what = $derived(isImage ? "image" : "frame");
</script>

<div
  class="popover ui-panel"
  class:ui-pinned={pinned}
  class:flash
  role="dialog"
  aria-label={isImage ? "Image details" : "Frame grids"}
  style:left="{x}px"
  style:top="{y}px"
  style:width="{width}px"
  bind:offsetHeight={height}
>
  <div class="head">
    <!-- The grip moves the popover by pointer only; the keyboard needs no moving. -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <span class="ui-grip" use:tooltip={{ label: "Drag to move" }} onpointerdown={ongrab}><Icon name="grip" size={14} /></span>
    <h3 class="ui-title">{isImage ? "Image" : "Grids"}</h3>
    <span class="title">{subject.kind === "image" ? subject.image.name : subject.frame.name}</span>
    <button
      type="button"
      class="ui-icon-btn ui-small ui-pin"
      use:tooltip={pinned ? { label: "Unpin and close" } : { label: "Pin here", detail: `Stays open for this ${what}` }}
      aria-label={isImage ? "Pin the details" : "Pin the grids"}
      aria-pressed={pinned}
      onmousedown={keepFocus}
      onclick={onpin}
    >
      <Icon name="pin" size={14} />
    </button>
    {#if !pinned}
      <button type="button" class="ui-icon-btn ui-small" use:tooltip={{ label: "Close" }} aria-label={isImage ? "Close the details" : "Close the grids"} onmousedown={keepFocus} onclick={onclose}>
        <Icon name="close" size={14} />
      </button>
    {/if}
  </div>
  <div class="body">
    {#if subject.kind === "image"}
      <ImageFields {engine} image={subject.image} />
    {:else}
      <FrameGrids {engine} frame={subject.frame} />
    {/if}
  </div>
</div>

<style>
  .popover {
    position: absolute;
    display: flex;
    flex-direction: column;
  }

  .flash {
    animation: flash 0.6s ease-out;
  }

  @keyframes flash {
    from {
      box-shadow: 0 0 0 4px var(--ui-accent-soft), var(--ui-shadow);
    }
  }

  .head {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 3px 3px 3px 2px;
    border-bottom: 1px solid var(--ui-line);
  }

  h3 {
    margin-left: 4px;
  }

  .title {
    flex: 1;
    min-width: 0;
    padding: 0 4px;
    overflow: hidden;
    color: var(--ui-text-2);
    font-size: var(--ui-small);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .body {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 12px 12px;
  }

</style>
