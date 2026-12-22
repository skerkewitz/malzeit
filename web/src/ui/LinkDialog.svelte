<script lang="ts">
  // The room's link to send, with a button that copies it (rooms spec, "The link to send"),
  // and its short link when there is one ("The short link to send").
  import Dialog from "./Dialog.svelte";
  import { copyText } from "./copy";

  let { links, shortLink, onclose }: { links: string[]; shortLink: string | null; onclose: () => void } = $props();
  let copied: string | null = $state(null);

  async function copy(link: string, field: HTMLInputElement): Promise<void> {
    await copyText(link, field);
    copied = link;
  }
</script>

{#snippet row(id: string, link: string, label: string)}
  <div class="link">
    <input {id} readonly value={link} aria-label={label} onfocus={(e) => e.currentTarget.select()} />
    <button type="button" onclick={() => copy(link, document.getElementById(id) as HTMLInputElement)}>{copied === link ? "Copied" : "Copy"}</button>
  </div>
{/snippet}

<Dialog title="Invite colleagues" class="ui-dialog invite" onescape={null} onanswer={onclose}>
  {#snippet children(answer)}
    <p>Send them this link. Everyone who opens it draws on this board with you.</p>
    {#each links as link, i (link)}
      {@render row(`link-${i}`, link, "Room link")}
    {/each}
    {#if shortLink}
      <p class="short">Or this short one, to read out or type:</p>
      {@render row("short-link", shortLink, "Short link")}
    {/if}
    <div class="buttons">
      <button type="button" class="primary" onclick={() => answer(null)}>Done</button>
    </div>
  {/snippet}
</Dialog>

<style>
  :global(.ui-dialog.invite) {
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

  .short {
    margin-top: 16px;
  }

  .buttons {
    margin-top: 16px;
  }
</style>
