<script lang="ts">
  // The people in the room, as avatars in the inspector's header; a click on someone follows
  // their view (rooms spec, "The people in the room"; presence spec, "Follow a person").
  import type { Person } from "../room/session";
  import { tooltip } from "./tooltip.svelte";

  let {
    people,
    you,
    following,
    onfollow,
  }: { people: Person[]; you: Person | null; following: string | null; onfollow: (client: string | null) => void } = $props();

  const initial = (name: string) => [...name.trim()][0]?.toUpperCase() ?? "?";
</script>

<div class="row" role="group" aria-label="People in the room">
  {#each people as person (person.client)}
    {#if person.client === you?.client}
      <span class="person you" {@attach tooltip(() => ({ label: `${person.name} (you)` }))} aria-label="{person.name} (you)" style:background={person.colour}>
        {initial(person.name)}
      </span>
    {:else}
      <button
        type="button"
        class={["person", { followed: following === person.client }]}
        aria-pressed={following === person.client}
        aria-label={person.name}
        {@attach tooltip(() => ({ label: following === person.client ? `Stop following ${person.name}` : `Follow ${person.name}` }))}
        style:background={person.colour}
        onclick={() => onfollow(following === person.client ? null : person.client)}
      >
        {initial(person.name)}
      </button>
    {/if}
  {/each}
</div>

<style>
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 0;
    padding-left: 4px;
    min-width: 0;
  }

  .person {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: 24px;
    height: 24px;
    margin-left: -4px;
    padding: 0;
    border: 2px solid var(--ui-surface);
    border-radius: 50%;
    color: var(--ui-on-color);
    font: 600 10px/1 system-ui, sans-serif;
    text-shadow: 0 0 2px rgba(0, 0, 0, 0.35);
  }

  button.person {
    cursor: pointer;
  }

  button.person:hover {
    transform: translateY(-1px);
  }

  .followed {
    box-shadow: 0 0 0 2px var(--ui-accent);
  }
</style>
