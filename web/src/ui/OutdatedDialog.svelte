<script lang="ts">
  // The room uses a newer malzeit than this page (rooms spec, "A room that uses a newer
  // malzeit"; ADR-6HR66APX). The server serves the newer app, so a reload is the way back in.
  import Dialog from "./Dialog.svelte";

  let { onreload }: { onreload: () => void } = $props();
</script>

<Dialog title="This room uses a newer malzeit">
  {#snippet children()}
    <p>
      Someone in the room has a newer version of malzeit, which can draw things this page cannot. Reload the page to get
      the new version and join again. This browser has kept a copy of the board as you saw it.
    </p>
    <div class="buttons">
      <button type="button" class="primary" onclick={onreload}>Reload</button>
    </div>
  {/snippet}
</Dialog>
