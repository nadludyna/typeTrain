<script lang="ts">
  // A mode's icon, drawn like the logo's engine: filled, in the mode's colour, on wheels. Together they are one
  // trip. Basics is the ticket that lets you aboard, with a key's home bump on it. Learn is a wagon with the
  // next one, not coupled yet, in dashes: the next letter stands the same way on the keyboard. Reinforce is the
  // wagon at speed, its front wheels off the rails.
  import type { Screen } from "../core/state.svelte";

  let { mode, color }: { mode: Screen; color: string } = $props();
</script>

<!-- --c the mode's colour, --e its deeper shade (wheels, couplings), --p the page under it (holes, marks) -->
<svg
  viewBox="0 0 24 24"
  aria-hidden="true"
  class="size-7 flex-none overflow-visible max-md:size-[22px]"
  style:--c={color}
  style:--e="color-mix(in srgb, {color} 62%, var(--color-paper))"
  style:--p="var(--color-paper)"
>
  {#if mode === "welcome"}
    <path
      fill="var(--c)"
      d="M4 5.5h16a2 2 0 0 1 2 2v2.2a2.3 2.3 0 0 0 0 4.6v2.2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2.2a2.3 2.3 0 0 0 0-4.6V7.5a2 2 0 0 1 2-2z"
    />
    <g fill="var(--p)">
      <circle cx="15.5" cy="8.6" r=".9" /><circle cx="15.5" cy="12" r=".9" /><circle cx="15.5" cy="15.4" r=".9" />
      <rect x="6" y="13.2" width="6" height="2" rx="1" />
    </g>
  {:else if mode === "learn"}
    <g fill="var(--e)">
      <circle cx="3.6" cy="19.6" r="2.3" /><circle cx="8.4" cy="19.6" r="2.3" /><rect x="10.8" y="11.5" width="2.8" height="1.8" />
    </g>
    <rect x=".5" y="5" width="11" height="12" rx="3.5" fill="var(--c)" />
    <g fill="var(--p)">
      <circle cx="3.6" cy="19.6" r=".9" /><circle cx="8.4" cy="19.6" r=".9" /><rect x="3.5" y="12" width="5" height="1.9" rx=".95" />
    </g>
    <g fill="none" stroke="var(--c)" stroke-linecap="round">
      <rect x="13.9" y="5.9" width="9.2" height="10.2" rx="2.8" stroke-width="1.8" stroke-dasharray="2.6 2.2" />
      <circle cx="16" cy="19.6" r="1.4" stroke-width="1.5" /><circle cx="21" cy="19.6" r="1.4" stroke-width="1.5" />
    </g>
  {:else}
    <g fill="var(--c)">
      <rect x="-4" y="5" width="9" height="2.2" rx="1.1" opacity=".8" /><rect x="-6" y="9.8" width="9" height="2.2" rx="1.1" opacity=".55" />
      <rect x="-3" y="14.6" width="6.5" height="2.2" rx="1.1" opacity=".3" />
    </g>
    <g transform="rotate(-9 14 12) translate(1.5 0)">
      <g fill="var(--e)"><circle cx="10" cy="19.9" r="2.9" /><circle cx="18.5" cy="19.9" r="2.9" /></g>
      <rect x="6" y="3" width="17" height="14.5" rx="4.5" fill="var(--c)" />
      <g fill="var(--p)">
        <circle cx="10" cy="19.9" r="1" /><circle cx="18.5" cy="19.9" r="1" /><rect x="10.5" y="11.5" width="8" height="2.3" rx="1.15" />
      </g>
    </g>
  {/if}
</svg>
