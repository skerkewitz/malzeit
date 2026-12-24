<script lang="ts" module>
  /** Gives each set of fields its own ids, for their labels. */
  let instances = 0;
</script>

<script lang="ts">
  // How an image's picture sits in its box, its name and description, which can be edited, and
  // its size, format, file size and ID (inspector spec, "Image details"; images spec). Used by the inspector and the Details
  // popover; both may show the same image, and the last edit wins.
  import { IMAGE_FITS, type Engine, type ImageInfo } from "../engine";
  import { formatBytes } from "./bytes";
  import ChoiceRow from "./ChoiceRow.svelte";
  import { textField } from "./typedField";

  let { engine, image }: { engine: Engine; image: ImageInfo } = $props();

  const FORMATS: Record<string, string> = { "image/png": "PNG", "image/jpeg": "JPEG" };
  const uid = `image-${++instances}`;

  let name = $state("");
  let description = $state("");
  /** Whether one of the fields has the focus: its echo must not undo keys typed. */
  let editing = false;
  let shown: string | null = null;

  $effect(() => {
    const { id, name: n, description: d } = image;
    if (editing && id === shown) return;
    shown = id;
    name = n;
    description = d;
  });

  // Each field is one step in the history, from its first change until it is left
  // (undo-history spec, "Image changes in the history").
  function focus(): void {
    engine.editImage(image.id);
    editing = true;
  }

  function blur(): void {
    engine.endEdit();
    editing = false;
  }
</script>

<div class="ui-row">
  <span class="ui-key">Mode</span>
  <ChoiceRow label="Mode" items={IMAGE_FITS} selected={image.fit} onpick={(fit) => engine.setImageFit(fit, [image.id])} takesFocus>
    {#snippet children(fit)}{fit.name}{/snippet}
  </ChoiceRow>
</div>
<div class="ui-row">
  <label class="ui-key" for="name-{uid}">Name</label>
  <input
    id="name-{uid}"
    class="ui-field"
    maxlength="200"
    bind:value={name}
    onfocus={focus}
    onblur={blur}
    oninput={() => engine.setImageFields({ name })}
    {@attach textField()}
  />
</div>
<div class="ui-row ui-top">
  <label class="ui-key" for="description-{uid}">Description</label>
  <textarea
    id="description-{uid}"
    class="ui-field"
    maxlength="5000"
    bind:value={description}
    onfocus={focus}
    onblur={blur}
    oninput={() => engine.setImageFields({ description })}
    {@attach textField()}
  ></textarea>
</div>
<dl class="ui-details">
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

<style>
  .id {
    color: var(--ui-text-3);
    font-family: var(--ui-mono);
  }
</style>
