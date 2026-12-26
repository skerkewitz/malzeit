<script lang="ts">
  // The menu at the top left of the board: open, save, the description and tags, export, find and a new board or room
  // (board-files, board-description, board-export, board-search, rooms, shape-meanings specs), with the board's name beside it, renamed in place
  // (page-layout spec, "Rename the board"). User guide leads to the guide on the web, and its last item shows the version and leads to /info.
  import { BUILD, GUIDE_URL, infoUrl } from "./build";
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import type { IconName } from "./icons";
  import { keepFocus } from "./keepFocus";
  import { KEYS } from "./keys";
  import Popup from "./Popup.svelte";
  import { tooltip } from "./tooltip.svelte";

  let {
    name,
    placeholder,
    inRoom,
    onopen,
    onsave,
    ondescription,
    onexport,
    onfind,
    onlegend,
    onnew,
    onmeanings,
    onshortcuts,
    keyHints,
    onkeyhints,
    onrename,
    most,
    width = $bindable(0),
    naming = $bindable(false),
  }: {
    /** The board's name, or null before it is saved, opened or named. */
    name: string | null;
    /** The name the next save would use. */
    placeholder: string;
    inRoom: boolean;
    onopen: () => void;
    onsave: () => void;
    /** Opens the dialog with the description and the tags. */
    ondescription: () => void;
    onexport: () => void;
    /** Opens the search on the board. */
    onfind: () => void;
    onlegend: () => void;
    onnew: () => void;
    /** Opens the help on what shapes and words mean. */
    onmeanings: () => void;
    onshortcuts: () => void;
    /** Whether the keys of the present action show. */
    keyHints: boolean;
    onkeyhints: (on: boolean) => void;
    onrename: (name: string) => void;
    /** The most width the menu and the name may take. */
    most: number;
    /** The width they take; while the name is written, the one they had before. */
    width?: number;
    /** Whether the name field has the focus. */
    naming?: boolean;
  } = $props();

  let boardName = $state("");

  $effect(() => {
    const next = name ?? "";
    // The trimmed name must not undo spaces typed.
    if (!naming) boardName = next;
  });

  let wide = $state(0);
  // Held while the name is written, so that the toolbar does not move with every letter.
  $effect(() => {
    if (!naming) width = wide;
  });

  function nameBlur(): void {
    naming = false;
    boardName = name ?? "";
  }

  function nameKey(e: KeyboardEvent): void {
    if (e.key === "Enter" || e.key === "Escape") (e.currentTarget as HTMLInputElement).blur();
  }

  let open = $state(false);

  /** The items that ask or show something first. */
  const DIALOGS = new Set(["Open", "Description and tags", "Export", "What shapes mean", "Keyboard shortcuts"]);

  let items: { label: string; icon: IconName; keys: string; run: () => void }[] = $derived([
    { label: "Open", icon: "open", keys: KEYS.open, run: onopen },
    { label: "Save", icon: "save", keys: KEYS.save, run: onsave },
    { label: "Description and tags", icon: "tag", keys: "", run: ondescription },
    { label: "Export", icon: "export", keys: KEYS.export, run: onexport },
    { label: "Find on the board", icon: "search", keys: KEYS.find, run: onfind },
    { label: "Insert legend", icon: "legend", keys: "", run: onlegend },
    { label: inRoom ? "New room" : "New board", icon: "newBoard", keys: "", run: onnew },
    { label: "What shapes mean", icon: "help", keys: "", run: onmeanings },
    { label: "Keyboard shortcuts", icon: "shortcuts", keys: KEYS.shortcuts, run: onshortcuts },
  ]);

  function choose(run: () => void): void {
    open = false;
    run();
  }
</script>

<div class="place" style:max-width="{most}px" bind:offsetWidth={wide}>
  <Popup label="Main menu" bind:open class="main-bar" panelClass="main-menu">
    {#snippet button(opener)}
      <Button {...opener} class="main-btn" tip={{ label: "Main menu" }} icon="menu"><Icon name="chevronDown" size={12} /></Button>
      <span class="divider"></span>
      <input
        class="name"
        maxlength="200"
        aria-label="Board name"
        {@attach tooltip(() => ({ label: "Board name", detail: "Click to rename" }))}
        spellcheck="false"
        {placeholder}
        bind:value={boardName}
        onfocus={() => (naming = true)}
        onblur={nameBlur}
        onkeydown={nameKey}
        oninput={() => onrename(boardName)}
      />
    {/snippet}
    {#each items as item, i (item.label)}
      {#if i === 6 || i === 7}<span role="separator"></span>{/if}
      {#if i === 7}
        <!-- Without a referrer: the address of a room is what lets people in. -->
        <a role="menuitem" href={GUIDE_URL} target="_blank" rel="noopener noreferrer" onmousedown={keepFocus} onclick={() => (open = false)}>
          <Icon name="guide" />
          <span class="label">User guide</span>
        </a>
      {/if}
      <Button role="menuitem" name={item.label} icon={item.icon} onclick={() => choose(item.run)}>
        <span class="label">{item.label}{DIALOGS.has(item.label) ? "\u2026" : ""}</span>
        <span class="keys">{item.keys}</span>
      </Button>
    {/each}
    <Button role="menuitemcheckbox" aria-checked={keyHints} name="Key hints" icon="keyboard" onclick={() => choose(() => onkeyhints(!keyHints))}>
      <span class="label">Key hints</span>
      <span class="keys">{keyHints ? "On" : "Off"}</span>
    </Button>
    <a role="menuitem" href={infoUrl(BUILD)} target="_blank" rel="noopener" onmousedown={keepFocus} onclick={() => (open = false)}>
      <Icon name="info" />
      <span class="label">About malzeit</span>
      <span class="keys">v{BUILD.version}</span>
    </a>
  </Popup>
</div>

<style>
  .place {
    position: absolute;
    top: 12px;
    left: 12px;
    width: max-content;
  }

  :global(.main-bar) {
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

  :global(.main-btn) {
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

  :global(.main-btn:hover),
  :global(.main-btn[aria-expanded="true"]) {
    background: var(--ui-hover);
  }

  /* As wide as its text, and shorter where `most` asks for it; NAME_LEAST in placement.ts counts on the least width. */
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

  :global(.main-menu) {
    min-width: 228px;
    border-radius: var(--ui-panel-radius);
    background: var(--ui-menu);
    box-shadow: var(--ui-menu-shadow);
    color: var(--ui-menu-text);
  }

  :global(.main-menu [role^="menuitem"]) {
    height: var(--ui-control);
  }

  :global(.main-menu [role^="menuitem"]:is(:hover, :focus-visible)) {
    background: var(--ui-accent);
  }

  .label {
    flex: 1;
  }

  .keys {
    color: var(--ui-menu-muted);
    font-variant-numeric: tabular-nums;
  }

  :global([role^="menuitem"]:hover) .keys {
    color: var(--ui-menu-text);
  }

  :global(.main-menu [role="separator"]) {
    background: var(--ui-menu-line);
  }
</style>
