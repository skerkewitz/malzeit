<script lang="ts">
  // The Details popover of an image (images spec): its name and description, which can be
  // edited, and its size, format, file size and ID. It is moved by its grip and can be pinned.
  import type { Engine, ImageInfo } from "../engine";
  import Icon from "./Icon.svelte";
  import { tooltip } from "./tooltip";
  import ImageFields from "./ImageFields.svelte";

  let {
    engine,
    image,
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
    image: ImageInfo;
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
</script>

<div
  class="popover ui-panel"
  class:ui-pinned={pinned}
  class:flash
  role="dialog"
  aria-label="Image details"
  style:left="{x}px"
  style:top="{y}px"
  style:width="{width}px"
  bind:offsetHeight={height}
>
  <div class="head">
    <!-- The grip moves the popover by pointer only; the keyboard needs no moving. -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <span class="ui-grip" use:tooltip={{ label: "Drag to move" }} onpointerdown={ongrab}><Icon name="grip" size={14} /></span>
    <h3 class="ui-title">Image</h3>
    <span class="title">{image.name}</span>
    <button
      type="button"
      class="ui-icon-btn ui-small ui-pin"
      use:tooltip={pinned ? { label: "Unpin and close" } : { label: "Pin here", detail: "Stays open for this image" }}
      aria-label="Pin the details"
      aria-pressed={pinned}
      onmousedown={keepFocus}
      onclick={onpin}
    >
      <Icon name="pin" size={14} />
    </button>
    {#if !pinned}
      <button type="button" class="ui-icon-btn ui-small" use:tooltip={{ label: "Close" }} aria-label="Close the details" onmousedown={keepFocus} onclick={onclose}>
        <Icon name="close" size={14} />
      </button>
    {/if}
  </div>
  <div class="body">
    <ImageFields {engine} {image} />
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
