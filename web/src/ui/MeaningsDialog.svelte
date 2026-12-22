<script lang="ts">
  // What each shape with a meaning and each word on an arrow stands for, with an example drawn as the
  // board draws it (shape-meanings spec, "Look up the meanings"). Escape closes it.
  import { ARROW_RULE, ARROW_WORDS, exampleOfShape, exampleOfWord, SHAPE_MEANINGS, type BoardObject, type Engine } from "../engine";
  import Dialog from "./Dialog.svelte";

  let { engine, onanswer }: { engine: Engine; onanswer: (answer: "legend" | null) => void } = $props();

  const groups: { name: string; rule?: string; wide?: boolean; items: { name: string; says: string; example: BoardObject[] }[] }[] = [
    ...SHAPE_MEANINGS.map((g) => ({ name: g.name, items: g.shapes.map((m) => ({ name: m.name, says: m.says, example: exampleOfShape(m) })) })),
    { name: "Words on arrows", rule: ARROW_RULE, wide: true, items: ARROW_WORDS.map((w) => ({ name: w.word, says: w.says, example: exampleOfWord(w) })) },
  ];

  const drawn = (example: BoardObject[]) => (node: HTMLElement) => node.replaceChildren(...[engine.draw(example)].filter((c) => c !== null));
</script>

<Dialog title="What shapes and arrows mean" class="ui-dialog meanings" onescape={null} {onanswer}>
  {#snippet children(answer)}
    <div class="list">
      {#each groups as group (group.name)}
        <section class={{ wide: group.wide }} aria-label={group.name}>
          <h3>{group.name}</h3>
          {#if group.rule}<p class="rule">{group.rule}.</p>{/if}
          <dl>
            {#each group.items as item (item.name)}
              <div class="item">
                <div class="example" aria-hidden="true" {@attach drawn(item.example)}></div>
                <dt>{item.name}</dt>
                <dd>{item.says}.</dd>
              </div>
            {/each}
          </dl>
        </section>
      {/each}
    </div>
    <p class="note">A shape needs no meaning. The plain shapes stand for whatever you like.</p>
    <div class="buttons">
      <button type="button" onclick={() => answer("legend")}>Insert legend</button>
      <!-- svelte-ignore a11y_autofocus (Enter closes, and does not insert) -->
      <button type="button" class="primary" autofocus onclick={() => answer(null)}>Close</button>
    </div>
  {/snippet}
</Dialog>

<style>
  :global(.ui-dialog.meanings) {
    box-sizing: border-box;
    width: min(760px, calc(100vw - 32px));
    max-width: none;
    max-height: calc(100vh - 32px);
  }

  :global(.ui-dialog.meanings[open]) {
    display: flex;
    flex-direction: column;
  }

  .list {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 8px 24px;
    min-height: 0;
    overflow: auto;
  }

  .wide {
    grid-column: 1 / -1;
  }

  h3 {
    margin: 0 0 4px;
    color: var(--ui-text-2);
    font-size: 13px;
    font-weight: 500;
  }

  .rule {
    margin: 0 0 4px;
  }

  dl {
    margin: 0;
  }

  .wide dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    column-gap: 24px;
  }

  .item {
    display: grid;
    grid-template-columns: 96px 1fr;
    align-items: center;
    column-gap: 12px;
    padding: 4px 0;
  }

  .wide .item {
    grid-template-columns: 190px 1fr;
  }

  .example {
    grid-row: 1 / 3;
  }

  /* The engine leaves 24 units of room around what it draws. */
  .example :global(canvas) {
    display: block;
    width: calc(100% + 16px);
    height: auto;
    margin: -8px;
  }

  dt {
    align-self: end;
    font-weight: 600;
  }

  dd {
    align-self: start;
    margin: 0;
    color: var(--ui-text-2);
  }

  .note {
    margin: 12px 0;
  }
</style>
