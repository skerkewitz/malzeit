<script lang="ts" module>
  /** Gives each popover its own field ids, for their labels. */
  let popovers = 0;
</script>

<script lang="ts">
  // The Details popover of an image (images spec): its name and description, which can be
  // edited, and its size, format, file size and ID. It is moved by its grip and can be pinned.
  import type { Engine, ImageInfo } from "../engine";
  import { formatBytes } from "./bytes";
  import Icon from "./Icon.svelte";

  let {
    engine,
    image,
    x,
    y,
    width,
    height = $bindable(0),
    pinned,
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
    ongrab: (e: PointerEvent) => void;
    onpin: () => void;
    onclose: () => void;
  } = $props();

  const FORMATS: Record<string, string> = { "image/png": "PNG", "image/jpeg": "JPEG" };
  const uid = `details-${++popovers}`;

  let name = $state("");
  let description = $state("");
  /** Whether one of the fields has the focus: its echo must not undo keys typed. */
  let editing = false;

  $effect(() => {
    const { name: n, description: d } = image;
    if (editing) return;
    name = n;
    description = d;
  });

  // Each field is one step in the history, from its first change until it is left (images
  // spec, "Image changes in the history").
  function focus(): void {
    engine.editImage(image.id);
    editing = true;
  }

  function blur(): void {
    engine.endEdit();
    editing = false;
  }

  const keepFocus = (e: MouseEvent) => e.preventDefault();
</script>

<div
  class="popover ui-panel"
  class:ui-pinned={pinned}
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
    <span class="ui-grip" title="Drag to move" onpointerdown={ongrab}><Icon name="grip" size={14} /></span>
    <h3>Image</h3>
    <span class="title">{image.name}</span>
    <button
      type="button"
      class="ui-icon-btn ui-small ui-pin"
      title={pinned ? "Unpin and close" : "Pin here: stays open for this image"}
      aria-label="Pin the details"
      aria-pressed={pinned}
      onmousedown={keepFocus}
      onclick={onpin}
    >
      <Icon name="pin" size={14} />
    </button>
    {#if !pinned}
      <button type="button" class="ui-icon-btn ui-small" title="Close" aria-label="Close the details" onmousedown={keepFocus} onclick={onclose}>
        <Icon name="close" size={14} />
      </button>
    {/if}
  </div>
  <div class="body">
    <div class="row">
      <label class="key" for="name-{uid}">Name</label>
      <input
        id="name-{uid}"
        class="field"
        maxlength="200"
        bind:value={name}
        onfocus={focus}
        onblur={blur}
        oninput={() => engine.setImageFields({ name })}
      />
    </div>
    <div class="row top">
      <label class="key" for="description-{uid}">Description</label>
      <textarea
        id="description-{uid}"
        class="field"
        maxlength="5000"
        bind:value={description}
        onfocus={focus}
        onblur={blur}
        oninput={() => engine.setImageFields({ description })}
      ></textarea>
    </div>
    <dl class="details">
      {#if image.picture}
        <dt>Size</dt>
        <dd>{image.picture.width} × {image.picture.height}</dd>
        <dt>Format</dt>
        <dd>{FORMATS[image.picture.type] ?? image.picture.type}</dd>
        <dt>File size</dt>
        <dd>{formatBytes(image.picture.bytes)}</dd>
      {/if}
      <dt>ID</dt>
      <dd class="id">{image.id}</dd>
    </dl>
  </div>
</div>

<style>
  .popover {
    position: absolute;
    display: flex;
    flex-direction: column;
  }

  .head {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 3px 3px 3px 2px;
    border-bottom: 1px solid var(--ui-line);
  }

  h3 {
    margin: 0 0 0 4px;
    font-size: 11px;
    font-weight: 600;
  }

  .title {
    flex: 1;
    min-width: 0;
    padding: 0 4px;
    overflow: hidden;
    color: var(--ui-text-2);
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .body {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 10px 12px 12px;
  }

  .row {
    display: grid;
    grid-template-columns: 70px 1fr;
    align-items: center;
  }

  .row.top {
    align-items: start;
  }

  .row.top .key {
    padding-top: 6px;
  }

  .key {
    color: var(--ui-text-2);
    font-size: 11px;
  }

  .field {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    height: var(--ui-control);
    padding: 0 7px;
    border: 1px solid transparent;
    border-radius: var(--ui-radius);
    background: var(--ui-field);
    color: var(--ui-text);
    font: inherit;
    user-select: text;
  }

  .field:hover {
    border-color: var(--ui-line);
  }

  .field:focus {
    outline: none;
    border-color: var(--ui-accent);
    background: #fff;
  }

  textarea.field {
    height: 64px;
    padding: 5px 7px;
    resize: vertical;
  }

  .details {
    display: grid;
    grid-template-columns: 70px 1fr;
    gap: 4px 0;
    margin: 4px 0 0;
    font-size: 11px;
  }

  .details dt {
    color: var(--ui-text-2);
  }

  .details dd {
    margin: 0;
    overflow-wrap: anywhere;
    font-variant-numeric: tabular-nums;
  }

  .details .id {
    color: var(--ui-text-3);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
</style>
