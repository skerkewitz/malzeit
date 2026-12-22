<script lang="ts">
  // The menu at the top left of the board: open, save, export and a new board or room
  // (board-files, board-export, rooms specs), with the board's name beside it, renamed in place
  // (page-layout spec, "Rename the board"). Its last item shows the version and leads to /info.
  import { BUILD, infoUrl } from "./build";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";
  import { KEYS } from "./keys";
  import { tooltip } from "./tooltip";

  let {
    name,
    placeholder,
    inRoom,
    onopen,
    onsave,
    onexport,
    onnew,
    onrename,
  }: {
    /** The board's name, or null before it is saved, opened or named. */
    name: string | null;
    /** The name the next save would use. */
    placeholder: string;
    inRoom: boolean;
    onopen: () => void;
    onsave: () => void;
    onexport: () => void;
    onnew: () => void;
    onrename: (name: string) => void;
  } = $props();

  let boardName = $state("");
  /** Whether the name field has the focus: the trimmed name must not undo spaces typed. */
  let naming = false;

  $effect(() => {
    const next = name ?? "";
    if (!naming) boardName = next;
  });

  function nameBlur(): void {
    naming = false;
    boardName = name ?? "";
  }

  function nameKey(e: KeyboardEvent): void {
    if (e.key === "Enter" || e.key === "Escape") (e.currentTarget as HTMLInputElement).blur();
  }

  let open = $state(false);
  let root: HTMLDivElement | undefined = $state();

  let items: { label: string; icon: IconName; keys: string; run: () => void }[] = $derived([
    { label: "Open", icon: "open", keys: KEYS.open, run: onopen },
    { label: "Save", icon: "save", keys: KEYS.save, run: onsave },
    { label: "Export", icon: "export", keys: KEYS.export, run: onexport },
    { label: inRoom ? "New room" : "New board", icon: "newBoard", keys: "", run: onnew },
  ]);

  function choose(run: () => void): void {
    open = false;
    run();
  }

  function onWindowDown(e: PointerEvent): void {
    if (open && root && !root.contains(e.target as Node)) open = false;
  }

  /** Escape closes the open menu wherever the focus is, since the menu button keeps the focus
   * where it was, and does nothing else (page-layout spec, "The menu"). */
  function onWindowKey(e: KeyboardEvent): void {
    if (!open || e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    open = false;
  }

  function onKey(e: KeyboardEvent): void {
    if (!open) return;
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const list = [...(root?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const at = list.indexOf(document.activeElement as HTMLElement);
    const next = e.key === "ArrowDown" ? (at + 1) % list.length : (at - 1 + list.length) % list.length;
    list[next]?.focus();
  }

  // Keeps the focus where it is, so a click does not end the text being written through a
  // lost focus.
  const keepFocus = (e: MouseEvent) => e.preventDefault();
</script>

<svelte:window onpointerdowncapture={onWindowDown} onkeydowncapture={onWindowKey} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="bar" bind:this={root} onkeydown={onKey}>
  <button
    type="button"
    class="icon menu"
    use:tooltip={{ label: "Main menu" }}
    aria-label="Main menu"
    aria-haspopup="menu"
    aria-expanded={open}
    onmousedown={keepFocus}
    onclick={() => (open = !open)}
  >
    <Icon name="menu" />
    <Icon name="chevronDown" size={12} />
  </button>
  <span class="divider"></span>
  <input
    class="name"
    maxlength="200"
    aria-label="Board name"
    use:tooltip={{ label: "Board name", detail: "Click to rename" }}
    spellcheck="false"
    {placeholder}
    bind:value={boardName}
    onfocus={() => (naming = true)}
    onblur={nameBlur}
    onkeydown={nameKey}
    oninput={() => onrename(boardName)}
  />
  {#if open}
    <div class="popup" role="menu" aria-label="Main menu">
      {#each items as item, i (item.label)}
        {#if i === 3}<span class="separator" role="separator"></span>{/if}
        <button type="button" role="menuitem" aria-label={item.label} onmousedown={keepFocus} onclick={() => choose(item.run)}>
          <Icon name={item.icon} />
          <span class="label">{item.label}{item.label === "Open" || item.label === "Export" ? "\u2026" : ""}</span>
          <span class="keys">{item.keys}</span>
        </button>
      {/each}
      <span class="separator" role="separator"></span>
      <a
        role="menuitem"
        href={infoUrl(BUILD)}
        target="_blank"
        rel="noopener"
        onmousedown={keepFocus}
        onclick={() => (open = false)}
      >
        <Icon name="info" />
        <span class="label">About malzeit</span>
        <span class="keys">v{BUILD.version}</span>
      </a>
    </div>
  {/if}
</div>

<style>
  .bar {
    position: absolute;
    top: 12px;
    left: 12px;
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    border-radius: var(--ui-panel-radius);
    background: var(--ui-surface);
    box-shadow: var(--ui-shadow);
    font: var(--ui-font);
    color: var(--ui-text);
    user-select: none;
  }

  .icon {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-width: var(--ui-control);
    height: var(--ui-control);
    padding: 0 6px;
    border: 0;
    border-radius: var(--ui-radius);
    background: transparent;
    color: inherit;
    cursor: pointer;
  }

  .icon:hover:not(:disabled),
  .menu[aria-expanded="true"] {
    background: var(--ui-hover);
  }

  .icon:disabled {
    color: var(--ui-text-3);
    cursor: default;
  }

  .name {
    field-sizing: content;
    min-width: 96px;
    max-width: 280px;
    height: var(--ui-control);
    box-sizing: border-box;
    padding: 0 8px;
    border: 1px solid transparent;
    border-radius: var(--ui-radius);
    background: transparent;
    color: var(--ui-text);
    font: inherit;
    font-weight: 500;
    text-overflow: ellipsis;
  }

  .name::placeholder {
    color: var(--ui-text-3);
    font-weight: 400;
  }

  .name:hover {
    background: var(--ui-hover);
  }

  .name:focus {
    border-color: var(--ui-accent);
    background: var(--ui-surface);
    outline: none;
  }

  .divider {
    width: 1px;
    height: 16px;
    margin: 0 2px;
    background: var(--ui-line);
  }

  .popup {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    min-width: 220px;
    padding: 4px;
    border-radius: var(--ui-panel-radius);
    background: var(--ui-menu);
    box-shadow: var(--ui-menu-shadow);
    color: var(--ui-menu-text);
  }

  [role="menuitem"] {
    display: flex;
    align-items: center;
    gap: 8px;
    box-sizing: border-box;
    width: 100%;
    height: var(--ui-control);
    padding: 0 8px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    text-decoration: none;
    cursor: pointer;
  }

  [role="menuitem"]:hover,
  [role="menuitem"]:focus-visible {
    outline: none;
    background: var(--ui-accent);
  }

  .label {
    flex: 1;
  }

  .keys {
    color: var(--ui-menu-muted);
    font-variant-numeric: tabular-nums;
  }

  [role="menuitem"]:hover .keys {
    color: var(--ui-menu-text);
  }

  .separator {
    display: block;
    height: 1px;
    margin: 4px 0;
    background: var(--ui-menu-line);
  }
</style>
