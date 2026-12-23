<script lang="ts">
  // The inspector's style rows in their groups (inspector spec, "Groups in the inspector"). The heading of
  // a group is a button that collapses it and then shows its values; a group of one row has its heading as
  // the row's label and stays open. "Collapse all" beside the title reaches every group.
  import Button from "./Button.svelte";
  import Icon from "./Icon.svelte";
  import { inGroups, isCollapsed, setCollapsed, type StyleRow } from "./inspectorGroups.svelte";

  let { title, about, rows }: { title: string; /** What the title is about, such as "2 objects". */ about: string; rows: readonly StyleRow[] } = $props();

  let groups = $derived(inGroups(rows));
  let folding = $derived(groups.filter((g) => g.rows.length > 1));
  /** Judged by the groups in sight, so that a press always changes something in sight. */
  let allCollapsed = $derived(folding.every(isCollapsed));
  let root: HTMLElement | undefined = $state();

  /** Collapses or opens `group`, or all, after a number being typed there has become a change. */
  function fold(on: boolean, group?: (typeof groups)[number]): void {
    const field = document.activeElement;
    if (field instanceof HTMLInputElement && root?.contains(field)) field.blur();
    setCollapsed(on, group);
  }

  /** Enter and Space press the button and do not reach the board. */
  function ownKeys(e: KeyboardEvent): void {
    if (e.key === "Enter" || e.key === " ") e.stopPropagation();
  }
</script>

<section bind:this={root}>
  <div class="heading">
    <h3 class="ui-title">{title}</h3>
    <span class="about">{about}</span>
    {#if folding.length}
      <Button class="all" text={allCollapsed ? "Expand all" : "Collapse all"} tip={{ label: allCollapsed ? "Expand all groups" : "Collapse all groups" }} onclick={() => fold(!allCollapsed)} onkeydown={ownKeys} />
    {/if}
  </div>
  {#each groups as group (group.id)}
    {const closed = $derived(group.rows.length > 1 && isCollapsed(group))}
    <div class="group">
      {#if group.rows.length > 1}
        <h4>
          <Button
            class="fold"
            name={group.name}
            tip={{ label: `${closed ? "Expand" : "Collapse"} ${group.name}`, ...(closed && { detail: group.rows.flatMap((r) => r.says ?? []).join(", ") }) }}
            aria-expanded={!closed}
            onclick={() => fold(!closed, group)}
            onkeydown={ownKeys}
          >
            <span class={["arrow", { closed }]}><Icon name="chevronDown" size={12} /></span>
            <span class="ui-title">{group.name}</span>
            {#if closed}
              <span class="brief">{#each group.rows as row, i (i)}{@render row.brief?.()}{/each}</span>
            {/if}
          </Button>
        </h4>
      {/if}
      {#if !closed}
        {#each group.rows as row, i (i)}
          <div class="ui-row style-row">
            {#if group.rows.length > 1}<span class="ui-key">{row.label}</span>{:else}<h4 class="ui-title">{group.name}</h4>{/if}
            {@render row.control()}
          </div>
        {/each}
      {/if}
    </div>
  {/each}
</section>

<style>
  section {
    border-bottom: 1px solid var(--ui-line);
  }

  .heading {
    display: flex;
    align-items: baseline;
    gap: 6px;
    min-height: 20px;
    padding: 8px 8px 6px 12px;
  }

  .about {
    color: var(--ui-text-3);
    font-size: var(--ui-small);
  }

  .heading :global(.all) {
    margin-left: auto;
    padding: 2px 4px;
    border: 0;
    border-radius: 4px;
    background: none;
    color: var(--ui-text-2);
    font: inherit;
    font-size: var(--ui-small);
    cursor: pointer;
  }

  .heading :global(.all:hover),
  h4 :global(.fold:hover) {
    background: var(--ui-hover);
  }

  .group {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 5px 12px;
    border-top: 1px solid var(--ui-line);
  }

  h4 {
    margin: 0;
  }

  /* The arrow stands in the margin, so that the names line up with the labels below them. */
  h4 :global(.fold) {
    display: flex;
    align-items: center;
    width: calc(100% + 16px);
    height: 26px;
    margin: 0 -4px 0 -12px;
    padding: 0 4px 0 0;
    border: 0;
    border-radius: 4px;
    background: none;
    color: var(--ui-text);
    font: inherit;
    cursor: pointer;
  }

  .arrow {
    display: flex;
    color: var(--ui-text-2);
  }

  .arrow.closed {
    transform: rotate(-90deg);
  }

  .brief {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: flex-end;
    gap: 7px;
    min-width: 0;
    color: var(--ui-text-2);
    font-size: var(--ui-small);
    font-weight: 400;
    white-space: nowrap;
  }

  /* The inspector is 240 pixels wide (ADR-6HP8KHFY): the style rows take a narrower label
   * column and slightly narrower buttons than other rows, so that seven fills and the three text
   * fits fit beside their labels. */
  .style-row {
    --swatch: 22px;
    --swatch-gap: 0;
    grid-template-columns: 58px 1fr;
  }

  .style-row :global(.ui-segments button) {
    min-width: 24px;
    padding: 0 2px;
  }
</style>
