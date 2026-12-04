<script lang="ts">
  // A mode's icon: one wagon of the logo's train, in the mode's colour, in three states. In Basics it stands
  // on its rail with a key's home bump on it; in Learn it carries a target, as Learn asks for accuracy first;
  // in Reinforce it is at speed, two arrows on it and the air streaming behind.
  import type { Screen } from "../core/state.svelte";

  let { mode, color }: { mode: Screen; color: string } = $props();

  const x = $derived(mode === "reinforce" ? 4.5 : 2.5); // the wagon's left side: at speed it leaves room for the air
</script>

<!-- --c the mode's colour, --e its deeper shade (wheels, the rail), --p the page under it (holes, marks) -->
<svg
  viewBox="0 0 24 24"
  aria-hidden="true"
  class="size-7 flex-none overflow-visible max-md:size-[22px]"
  style:--c={color}
  style:--e="color-mix(in srgb, {color} 62%, var(--color-paper))"
  style:--p="var(--color-paper)"
>
  {#if mode === "welcome"}
    <rect y="22.3" width="24" height="1.7" rx=".85" fill="var(--e)" />
  {:else if mode === "reinforce"}
    <g fill="var(--c)">
      <rect x="-4" y="4.5" width="6.5" height="2.2" rx="1.1" opacity=".8" /><rect x="-6" y="9" width="7" height="2.2" rx="1.1" opacity=".55" />
      <rect x="-3.5" y="13.5" width="5" height="2.2" rx="1.1" opacity=".3" />
    </g>
  {/if}
  <g fill="var(--e)"><circle cx={x + 5} cy="19.4" r="3" /><circle cx={x + 14} cy="19.4" r="3" /></g>
  <g fill="var(--p)"><circle cx={x + 5} cy="19.4" r="1.05" /><circle cx={x + 14} cy="19.4" r="1.05" /></g>
  <rect {x} y="2.5" width="19" height="15" rx="4.8" fill="var(--c)" />
  {#if mode === "welcome"}
    <rect x="8" y="11.3" width="8" height="2.3" rx="1.15" fill="var(--p)" />
  {:else if mode === "learn"}
    <circle cx="12" cy="10" r="4.3" fill="none" stroke="var(--p)" stroke-width="1.9" /><circle cx="12" cy="10" r="1.5" fill="var(--p)" />
  {:else}
    <path
      d="M9.5 6.5l3.5 3.5-3.5 3.5M14.5 6.5l3.5 3.5-3.5 3.5"
      fill="none"
      stroke="var(--p)"
      stroke-width="2.2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {/if}
</svg>
