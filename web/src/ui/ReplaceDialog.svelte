<script lang="ts">
  // The question before an opened file replaces unsaved changes (board-files spec, "Ask before
  // unsaved changes are replaced"), and before it replaces a room's board for everyone in it
  // ("Open a file in a room"). Escape answers no.
  import { onMount } from "svelte";

  let { fileName, forEveryone = false, onanswer }: { fileName: string; forEveryone?: boolean; onanswer: (replace: boolean) => void } = $props();
  let dialog: HTMLDialogElement | undefined = $state();

  onMount(() => dialog?.showModal());

  function answer(replace: boolean): void {
    dialog?.close();
    onanswer(replace);
  }
</script>

<dialog bind:this={dialog} aria-labelledby="replace-title" oncancel={(e) => { e.preventDefault(); answer(false); }}>
  {#if forEveryone}
    <h2 id="replace-title">Replace the board for everyone?</h2>
    <p>Opening "{fileName}" replaces the board of everyone in the room. You can undo it.</p>
  {:else}
    <h2 id="replace-title">Replace the board?</h2>
    <p>The board has unsaved changes. Opening "{fileName}" replaces them.</p>
  {/if}
  <div class="buttons">
    <button type="button" onclick={() => answer(false)}>Cancel</button>
    <button type="button" class="primary" onclick={() => answer(true)}>Replace</button>
  </div>
</dialog>

<style>
  dialog {
    max-width: 420px;
    padding: 20px 24px;
    border: 1px solid #ddd;
    border-radius: 8px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
    font-size: 14px;
  }

  dialog::backdrop {
    background: rgba(0, 0, 0, 0.15);
  }

  h2 {
    margin: 0 0 8px;
    font-size: 16px;
  }

  p {
    margin: 0 0 16px;
  }

  .buttons {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  button {
    padding: 6px 14px;
    border: 1px solid #ccc;
    border-radius: 6px;
    background: #fff;
    font: inherit;
    cursor: pointer;
  }

  .primary {
    border-color: #1971c2;
    background: #1971c2;
    color: #fff;
  }
</style>
