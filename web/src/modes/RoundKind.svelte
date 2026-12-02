<script lang="ts">
  // Reinforce's kind of round under the text, where it stays while you type
  // (the line over the text steps back then): its name, unless it is the usual
  // round, and in a clean round its strikes, one mark a mistake.
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";

  let { mistakes, of }: { mistakes: number; of: number } = $props();

  const kind = $derived(app.kind.reinforce);
</script>

{#if kind}
  <span class="flex flex-none items-center gap-2.5">
    <span class="font-ui font-semibold text-accent-text">{T.kind[kind]}</span>
    {#if of}
      <span class="flex items-center gap-1" role="img" aria-label={T.kind.strikes(Math.min(mistakes, of), of)}>
        {#each Array(of) as _, i (i)}
          <span class="size-2 rounded-full transition-colors {i < mistakes ? 'bg-bad' : 'bg-track'}"></span>
        {/each}
      </span>
    {/if}
  </span>
{/if}
