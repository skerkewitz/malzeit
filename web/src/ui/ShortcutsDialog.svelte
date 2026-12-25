<script lang="ts">
  // Every key of malzeit and what it does, from the table the listeners read (keyboard-shortcuts spec). Escape closes it.
  import { HELD_KEYS, KEY_SECTIONS, KEY_TABLE } from "../engine";
  import Dialog from "./Dialog.svelte";
  import { keyLabel } from "./keys";

  let { onclose }: { onclose: () => void } = $props();

  const shown = Object.values(KEY_TABLE).filter((entry) => !entry.hidden);
  const groups = Object.entries(KEY_SECTIONS).map(([id, { name }]) => ({ name, items: shown.filter((entry) => entry.section === id) }));
</script>

{#snippet row(keys: readonly string[], does: string)}
  <div class="item">
    <dt>{#each keys as key, i (key)}{#if i > 0}{" or "}{/if}<kbd>{keyLabel(key)}</kbd>{/each}</dt>
    <dd>{does}</dd>
  </div>
{/snippet}

<Dialog title="Keyboard shortcuts" class="ui-dialog shortcuts" onescape={null} onanswer={onclose}>
  {#snippet children(answer)}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (so that the arrow keys scroll it) -->
    <div class="list" tabindex="0" role="group" aria-label="All keys">
      <section class="held" aria-label="Held with the mouse">
        <h3>Held with the mouse</h3>
        <dl>
          {#each HELD_KEYS as { keys, does } (keys)}{@render row([keys], does)}{/each}
        </dl>
        <p class="note">While you draw or move something, the hint bar at the bottom shows the keys that change it.</p>
      </section>
      {#each groups as { name, items } (name)}
        <section aria-label={name}>
          <h3>{name}</h3>
          <dl>
            {#each items as { keys, does } (does)}{@render row(keys, does)}{/each}
          </dl>
        </section>
      {/each}
    </div>
    <div class="buttons">
      <!-- svelte-ignore a11y_autofocus (Enter closes) -->
      <button type="button" class="primary" autofocus onclick={() => answer(null)}>Close</button>
    </div>
  {/snippet}
</Dialog>

<style>
  :global(.ui-dialog.shortcuts) {
    box-sizing: border-box;
    width: min(980px, calc(100vw - 32px));
    max-width: none;
    max-height: calc(100vh - 32px);
  }

  :global(.ui-dialog.shortcuts[open]) {
    display: flex;
    flex-direction: column;
  }

  .list {
    min-height: 0;
    margin-bottom: 12px;
    overflow: auto;
    columns: 280px;
    column-gap: 32px;
  }

  section {
    margin-bottom: 14px;
    break-inside: avoid;
  }

  h3 {
    margin: 0 0 4px;
    color: var(--ui-text-2);
    font-size: 13px;
    font-weight: 500;
  }

  dl {
    margin: 0;
  }

  .item {
    display: grid;
    grid-template-columns: 116px 1fr;
    align-items: baseline;
    column-gap: 12px;
    padding: 2px 0;
  }

  .held .item {
    grid-template-columns: 48px 1fr;
  }

  dd {
    margin: 0;
  }

  kbd {
    display: inline-block;
    margin-bottom: 2px;
    padding: 1px 4px;
    border: 1px solid var(--ui-line);
    border-radius: 4px;
    background: var(--ui-field);
    color: var(--ui-text-2);
    font: inherit;
    font-size: var(--ui-small);
    white-space: nowrap;
  }

  .note {
    margin: 4px 0 0;
    color: var(--ui-text-2);
  }
</style>
