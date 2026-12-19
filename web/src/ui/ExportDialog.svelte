<script lang="ts" module>
  export type ExportAction = "copy" | "png" | "svg";
</script>

<script lang="ts">
  // What to export and how (board-export spec, "Export dialog"). Escape cancels. The answer is
  // given inside the click, so that copying to the clipboard counts as the user's action.
  import { onMount } from "svelte";
  import type { Background } from "../engine";

  let {
    selected,
    background = $bindable(),
    canCopy,
    onanswer,
  }: { selected: number; background: Background; canCopy: boolean; onanswer: (action: ExportAction | null) => void } = $props();
  let dialog: HTMLDialogElement | undefined = $state();

  onMount(() => dialog?.showModal());

  function answer(action: ExportAction | null): void {
    dialog?.close();
    onanswer(action);
  }
</script>

<dialog bind:this={dialog} aria-labelledby="export-title" oncancel={(e) => { e.preventDefault(); answer(null); }}>
  <h2 id="export-title">Export</h2>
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
</dialog>

<style>
  dialog {
    max-width: 480px;
    padding: 20px 24px;
    border: 1px solid var(--ui-line);
    border-radius: 8px;
    box-shadow: var(--ui-shadow);
    font-size: 14px;
  }

  dialog::backdrop {
    background: var(--ui-backdrop);
  }

  h2 {
    margin: 0 0 8px;
    font-size: 16px;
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

  .buttons {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  button {
    padding: 6px 14px;
    border: 1px solid var(--ui-edge-strong);
    border-radius: 6px;
    background: var(--ui-surface);
    font: inherit;
    cursor: pointer;
  }

  .primary {
    border-color: var(--ui-accent);
    background: var(--ui-accent);
    color: var(--ui-on-color);
  }
</style>
