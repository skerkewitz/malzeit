<script lang="ts" module>
  export type ExportAction = "copy" | "png" | "svg";
</script>

<script lang="ts">
  // What to export and how (board-export spec, "Export dialog"). Escape cancels. The answer is
  // given inside the click, so that copying to the clipboard counts as the user's action.
  import Dialog from "./Dialog.svelte";
  import type { Background } from "../engine";

  let {
    selected,
    background = $bindable(),
    canCopy,
    onanswer,
  }: { selected: number; background: Background; canCopy: boolean; onanswer: (action: ExportAction | null) => void } = $props();
</script>

<Dialog title="Export" class="ui-dialog export" onescape={null} {onanswer}>
  {#snippet children(answer)}
    <p class="what">
      {selected === 0 ? "The whole board" : selected === 1 ? "The selected object" : `The ${selected} selected objects`}
    </p>
    <fieldset>
      <legend>Background</legend>
      <label><input type="radio" name="background" value="white" bind:group={background} /> White</label>
      <label><input type="radio" name="background" value="transparent" bind:group={background} /> Transparent</label>
    </fieldset>
    <div class="buttons">
      <button type="button" onclick={() => answer(null)}>Cancel</button>
      {#if canCopy}
        <button type="button" onclick={() => answer("copy")}>Copy image</button>
      {/if}
      <button type="button" onclick={() => answer("svg")}>Download SVG</button>
      <button type="button" class="primary" onclick={() => answer("png")}>Download PNG</button>
    </div>
  {/snippet}
</Dialog>

<style>
  :global(.ui-dialog.export) {
    max-width: 480px;
  }

  .what {
    margin: 0 0 12px;
  }

  fieldset {
    display: flex;
    gap: 16px;
    margin: 0 0 16px;
    padding: 0;
    border: 0;
  }

  legend {
    float: left;
    margin-right: 4px;
    padding: 0;
  }

  label {
    display: flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
  }
</style>
