<script lang="ts">
  // The description of the board and its tags (board-description spec). Save opens it when the
  // description is missing, and the main menu at any time. What others in the room change
  // meanwhile shows, but for what was typed here.
  import { onMount } from "svelte";
  import { MAX_DESCRIPTION, MAX_TAG, MAX_TAGS, tagKey, tagsOf, withAbout, type AboutChanges, type AboutEntry } from "../engine";
  import Dialog from "./Dialog.svelte";
  import Icon from "./Icon.svelte";

  let { about, saving, onanswer }: {
    about: AboutEntry;
    /** Whether the board is saved afterwards, which needs a description. */
    saving: boolean;
    /** The description and the tags to have now, or null for Cancel. */
    onanswer: (to: AboutEntry | null) => void;
  } = $props();

  let changes: AboutChanges = $state.raw({});
  let tag = $state("");
  let field: HTMLTextAreaElement | undefined = $state();
  let tagField: HTMLInputElement | undefined = $state();

  const shown = $derived(withAbout(about, changes));
  const tags = $derived(tagsOf(shown));
  const description = $derived(changes.description ?? (changes.description === null ? "" : (about.description ?? "")));
  const full = $derived(tags.length >= MAX_TAGS);

  onMount(() => field?.focus());

  /** Takes the tag being typed into the list; one that is there keeps its spelling. */
  function addTag(): void {
    const text = tag.trim();
    tag = "";
    if (text && !full && !(tagKey(text) in shown)) changes = { ...changes, [tagKey(text)]: text };
  }

  function removeTag(name: string): void {
    changes = { ...changes, [tagKey(name)]: null };
    tagField?.focus();
  }

  function onTagKey(e: KeyboardEvent): void {
    if (e.isComposing || (e.key !== "Enter" && e.key !== ",") || (e.key === "Enter" && !tag.trim())) return;
    e.preventDefault();
    addTag();
  }
</script>

<Dialog title="Description and tags" class="ui-dialog description" onescape={null} {onanswer}>
  {#snippet children(answer)}
    <form
      onsubmit={(e) => {
        e.preventDefault();
        if (saving && !shown.description) return;
        // A tag that was typed and not added yet counts.
        addTag();
        answer(shown);
      }}
    >
      <p>{saving ? "Say what this board is about, so that its file can be found again." : "They are saved in the board's file, so that it can be found again."}</p>
      <label for="board-description">Description</label>
      <textarea
        id="board-description"
        rows="3"
        maxlength={MAX_DESCRIPTION}
        bind:this={field}
        value={description}
        oninput={(e) => (changes = { ...changes, description: e.currentTarget.value })}
      ></textarea>
      <label for="board-tag">Tags <span class="aside">(optional)</span></label>
      {#if tags.length}
        <ul aria-label="Tags of the board">
          {#each tags as name (tagKey(name))}
            <li>
              <span>{name}</span>
              <button type="button" class="remove" aria-label="Remove tag {name}" onclick={() => removeTag(name)}><Icon name="close" size={12} /></button>
            </li>
          {/each}
        </ul>
      {/if}
      <input
        id="board-tag"
        maxlength={MAX_TAG}
        disabled={full}
        placeholder={full ? `A board has at most ${MAX_TAGS} tags` : "Type a tag and press Enter"}
        autocomplete="off"
        spellcheck="false"
        bind:this={tagField}
        bind:value={tag}
        onkeydown={onTagKey}
      />
      <div class="buttons">
        <button type="button" onclick={() => answer(null)}>Cancel</button>
        <button type="submit" class="primary" disabled={saving && !shown.description}>{saving ? "Save" : "Done"}</button>
      </div>
    </form>
  {/snippet}
</Dialog>

<style>
  :global(.ui-dialog.description) {
    box-sizing: border-box;
    width: 420px;
  }

  label {
    display: block;
    margin-bottom: 4px;
    font-weight: 600;
  }

  .aside {
    color: var(--ui-text-2);
    font-weight: 400;
  }

  textarea,
  input {
    box-sizing: border-box;
    width: 100%;
    margin-bottom: 16px;
    padding: 6px 8px;
    border: 1px solid var(--ui-edge-strong);
    border-radius: 6px;
    font: inherit;
  }

  textarea {
    display: block;
    resize: vertical;
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0 0 8px;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    box-sizing: border-box;
    align-items: center;
    max-width: 100%;
    padding-left: 8px;
    border-radius: 6px;
    background: var(--ui-hover);
  }

  li span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .remove {
    display: flex;
    padding: 6px;
    border: 0;
    background: transparent;
    color: var(--ui-text-2);
  }

  .remove:hover {
    color: var(--ui-text);
  }

  /* An iPhone zooms the page into a field with smaller text, and leaves it so. */
  @media (pointer: coarse) {
    textarea,
    input {
      font-size: 16px;
    }
  }
</style>
