<script lang="ts">
  // A short message at the bottom of the window, such as why a file was not opened
  // (board-files and board-storage specs). It goes after a while or with its close button.
  import { tooltip } from "./tooltip.svelte";

  let { message, ondismiss }: { message: string; ondismiss: () => void } = $props();

  $effect(() => {
    void message;
    const timer = setTimeout(ondismiss, 8000);
    return () => clearTimeout(timer);
  });
</script>

<div class="notice" role="alert">
  <span>{message}</span>
  <button type="button" aria-label="Dismiss" {@attach tooltip(() => ({ label: "Dismiss" }))} onclick={ondismiss}>×</button>
</div>

<style>
  .notice {
    position: absolute;
    bottom: 76px;
    left: 50%;
    transform: translateX(-50%);
    width: max-content;
    box-sizing: border-box;
    max-width: min(560px, calc(100% - 48px));
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 8px 10px 16px;
    border-radius: 8px;
    background: var(--ui-menu);
    color: var(--ui-menu-text);
    font-size: 14px;
    box-shadow: var(--ui-menu-shadow);
  }

  button {
    border: none;
    background: none;
    color: inherit;
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
  }
</style>
