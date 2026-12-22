<script lang="ts">
  // A question before something is lost or left: a new board (board-files spec, "Start a new
  // board") or a new room (rooms spec, "Start a new room"). Escape answers no.
  import Dialog from "./Dialog.svelte";

  let { title, text, confirm, onanswer }: { title: string; text: string; confirm: string; onanswer: (yes: boolean) => void } = $props();
</script>

<Dialog {title} onescape={false} {onanswer}>
  {#snippet children(answer)}
    <p>{text}</p>
    <div class="buttons">
      <button type="button" onclick={() => answer(false)}>Cancel</button>
      <button type="button" class="primary" onclick={() => answer(true)}>{confirm}</button>
    </div>
  {/snippet}
</Dialog>
