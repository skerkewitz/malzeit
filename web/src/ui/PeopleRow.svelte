<script lang="ts">
  // The people in the room, as avatars in the inspector's header; a click on someone follows
  // their view (rooms spec, "The people in the room"; presence spec, "Follow a person").
  import { untrack } from "svelte";
  import type { Person } from "../room/session";
  import Icon from "./Icon.svelte";
  import { tooltip } from "./tooltip.svelte";

  let {
    people,
    you,
    following,
    onfollow,
  }: { people: Person[]; you: Person | null; following: string | null; onfollow: (client: string | null) => void } = $props();

  const initial = (name: string) => [...name.trim()][0]?.toUpperCase() ?? "?";
  /** Starts the eye's fading at `since`, once: people who come and go meanwhile do not move it. */
  const goOn = (eye: HTMLElement, since = 0) => void (eye.style.animationDelay = `${since - Date.now()}ms`);
  /** When an agent last learned something from an open page: a picture of the board, or what the user has selected. */
  const seen = (p: Person) => Math.max(p.looked ?? 0, p.sawSelection ?? 0);
  const sightings = (p: Person) =>
    [p.looked && `Looked at a picture of the board at ${clock(p.looked)}`, p.sawSelection && `Saw what you have selected at ${clock(p.sawSelection)}`].filter(Boolean).join(". ") || undefined;
  const clock = (time: number) => new Date(time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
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
        {@attach tooltip(() => ({ label: following === person.client ? `Stop following ${person.name}` : `Follow ${person.name}`, detail: sightings(person) }))}
        style:background={person.colour}
        onclick={() => onfollow(following === person.client ? null : person.client)}
      >
        {initial(person.name)}
        {#if seen(person)}
          {#key seen(person)}
            <!-- It fades by itself; a row that is shown anew goes on from where the time is. -->
            <span class="looked" {@attach (el) => untrack(() => goOn(el, seen(person)))}><Icon name="eye" size={10} /></span>
          {/key}
        {/if}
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
    position: relative;
    cursor: pointer;
  }

  button.person:hover {
    transform: translateY(-1px);
  }

  /* An agent looked at a picture of the board, or saw what the user has selected (presence spec, "Who looked at a
     picture" and "Who asked for your selection"). */
  .looked {
    position: absolute;
    right: -5px;
    bottom: -5px;
    display: grid;
    place-items: center;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--ui-surface);
    box-shadow: var(--ui-raise);
    color: var(--ui-text);
    pointer-events: none;
    animation: looked 10s forwards;
  }

  @keyframes looked {
    90% {
      opacity: 1;
      visibility: visible;
    }
    100% {
      opacity: 0;
      visibility: hidden;
    }
  }

  .followed {
    box-shadow: 0 0 0 2px var(--ui-accent);
  }
</style>
