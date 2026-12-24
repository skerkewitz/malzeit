<script lang="ts">
  // What an editor of a source says while the source is too long for the diagram (mermaid-diagrams spec,
  // "A source that is too long"), with the way back to the diagram's own source.
  import Button from "./Button.svelte";

  let { message, ondiscard }: { message: string; ondiscard: () => void } = $props();
</script>

<div class="too-long">
  <p role="status">{message} The diagram keeps its last source that fits.</p>
  <Button class="ui-button" tip={{ label: "Discard", detail: "Drops what you typed and goes back to the diagram's source" }} text="Discard" onclick={ondiscard} takesFocus />
</div>

<style>
  .too-long {
    flex: none;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  p {
    flex: 1;
    margin: 0;
    color: var(--ui-error);
    font-size: 12px;
    line-height: 1.4;
  }
</style>
