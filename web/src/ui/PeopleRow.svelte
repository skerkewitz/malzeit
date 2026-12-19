<script lang="ts">
  // The people in the room, at the top right of the board; a click on someone follows their
  // view (rooms spec, "The people in the room"; presence spec, "Follow a person").
  import type { Person } from "../room/session";

  let {
    top = 64,
    people,
    you,
    following,
    lost,
    onfollow,
  }: { top?: number; people: Person[]; you: Person | null; following: string | null; lost: boolean; onfollow: (client: string | null) => void } = $props();
</script>

<!-- Below the toolbar, however many rows it has. -->
<div class="row" aria-label="People in the room" style:top="{top}px">
  {#if lost}
    <span class="lost" role="status">Connection lost. Keep drawing: your changes are sent when it is back.</span>
  {/if}
  {#each people as person (person.client)}
    {#if person.client === you?.client}
      <span class="person you" title="You">
        <span class="dot" style:background={person.colour}></span>{person.name} (you)
      </span>
    {:else}
      <button
        type="button"
        class="person"
        class:followed={following === person.client}
        aria-pressed={following === person.client}
        title={following === person.client ? `Stop following ${person.name}` : `Follow ${person.name}`}
        onclick={() => onfollow(following === person.client ? null : person.client)}
      >
        <span class="dot" style:background={person.colour}></span>{person.name}
      </button>
    {/if}
  {/each}
</div>

<style>
  .row {
    position: absolute;
    right: 12px;
    max-width: calc(100% - 24px);
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 4px;
    font-size: 13px;
    pointer-events: none;
  }

  .person,
  .lost {
    pointer-events: auto;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px 4px 8px;
    border: 1px solid #ddd;
    border-radius: 16px;
    background: #fff;
    font: inherit;
    white-space: nowrap;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
  }

  button.person {
    cursor: pointer;
  }

  .followed {
    border-color: #1e1e1e;
    box-shadow: 0 0 0 1px #1e1e1e;
  }

  .you {
    color: #555;
  }

  .lost {
    background: #fff3bf;
    border-color: #f0c000;
  }

  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
  }
</style>
