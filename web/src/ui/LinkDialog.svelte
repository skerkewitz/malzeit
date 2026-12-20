<script lang="ts">
  // The room's link to send, with a button that copies it (rooms spec, "The link to send").
  import { onMount } from "svelte";
  import { copyText } from "./copy";

  let { links, onclose }: { links: string[]; onclose: () => void } = $props();
  let dialog: HTMLDialogElement | undefined = $state();
  let copied: string | null = $state(null);

  onMount(() => dialog?.showModal());

  async function copy(link: string, field: HTMLInputElement): Promise<void> {
    await copyText(link, field);
    copied = link;
  }

  function close(): void {
    dialog?.close();
    onclose();
  }
</script>

<dialog class="ui-dialog" bind:this={dialog} aria-labelledby="link-title" oncancel={(e) => { e.preventDefault(); close(); }}>
  <h2 id="link-title">Invite colleagues</h2>
  <p>Send them this link. Everyone who opens it draws on this board with you.</p>
  {#each links as link (link)}
    {@const id = `link-${links.indexOf(link)}`}
    <div class="link">
      <input {id} readonly value={link} aria-label="Room link" onfocus={(e) => e.currentTarget.select()} />
      <button type="button" onclick={() => copy(link, document.getElementById(id) as HTMLInputElement)}>{copied === link ? "Copied" : "Copy"}</button>
    </div>
  {/each}
  <div class="buttons">
    <button type="button" class="primary" onclick={close}>Done</button>
  </div>
</dialog>

<style>
  dialog {
    max-width: 560px;
  }

  .link {
    display: flex;
    gap: 8px;
    margin-bottom: 8px;
  }

  input {
    flex: 1;
    min-width: 320px;
    padding: 6px 8px;
    border: 1px solid var(--ui-edge-strong);
    border-radius: 6px;
    font: inherit;
  }

  .buttons {
    margin-top: 16px;
  }
</style>
