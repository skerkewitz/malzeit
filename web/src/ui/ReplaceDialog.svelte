<script lang="ts">
  // The question before an opened file replaces unsaved changes (board-files spec, "Ask before
  // unsaved changes are replaced"), and before it replaces a room's board for everyone in it
  // ("Open a file in a room"). Escape answers no.
  import Dialog from "./Dialog.svelte";

  let { fileName, forEveryone = false, onanswer }: { fileName: string; forEveryone?: boolean; onanswer: (replace: boolean) => void } = $props();
</script>

<Dialog title={forEveryone ? "Replace the board for everyone?" : "Replace the board?"} onescape={false} {onanswer}>
  {#snippet children(answer)}
    {#if forEveryone}
      <p>Opening "{fileName}" replaces the board of everyone in the room. You can undo it.</p>
    {:else}
      <p>The board has unsaved changes. Opening "{fileName}" replaces them.</p>
    {/if}
    <div class="buttons">
      <button type="button" onclick={() => answer(false)}>Cancel</button>
      <button type="button" class="primary" onclick={() => answer(true)}>Replace</button>
    </div>
  {/snippet}
</Dialog>
