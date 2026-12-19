<script lang="ts">
  // The room's link to send, with a button that copies it (rooms spec, "The link to send").
  import { onMount } from "svelte";

  let { links, onclose }: { links: string[]; onclose: () => void } = $props();
  let dialog: HTMLDialogElement | undefined = $state();
  let copied: string | null = $state(null);

  onMount(() => dialog?.showModal());

  /** navigator.clipboard needs a secure context; a colleague's page at a network address is
   * not one, and copying the selected text works there too. */
  async function copy(link: string, field: HTMLInputElement): Promise<void> {
    try {
      if (!window.isSecureContext || !navigator.clipboard) throw new Error("no clipboard");
      await navigator.clipboard.writeText(link);
    } catch {
      field.select();
      document.execCommand("copy");
    }
    copied = link;
  }

  function close(): void {
    dialog?.close();
    onclose();
  }
</script>

<dialog bind:this={dialog} aria-labelledby="link-title" oncancel={(e) => { e.preventDefault(); close(); }}>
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

  .link {
    display: flex;
    gap: 8px;
    margin-bottom: 8px;
  }

  input {
    flex: 1;
    min-width: 320px;
    padding: 6px 8px;
    border: 1px solid #ccc;
    border-radius: 6px;
    font: inherit;
  }

  .buttons {
    margin-top: 16px;
  }

  .primary {
    border-color: #1971c2;
    background: #1971c2;
    color: #fff;
  }
</style>
