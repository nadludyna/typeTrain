<script lang="ts">
  // A Learn or Reinforce round's result, where its text stood, read in one
  // look: the mode's own measure as a big number on its scale, the notch at
  // the mode's mark (green once reached), its change against the rounds
  // before; what the round changed, as the headline on the right; under it,
  // quietly, the other two measures and the way on: the same tab chip in every
  // mode. In Learn and Reinforce the next round's first letter also takes it
  // away (typing/Typing.svelte).
  import { T } from "../core/texts.svelte";
  import Chip from "./Chip.svelte";
  import { against, changeChip, deltaChip, MEASURE, markLabel } from "./look";
  import type { RoundResult } from "./result";
  import ResultScale from "./ResultScale.svelte";

  // region: false inside Freetype's card, which is the region itself
  let { result, region = true }: { result: RoundResult; region?: boolean } = $props();

  const main = $derived(result.measures[0]);
  const rest = $derived(result.measures.slice(1));
</script>

<section class="enter flex h-full w-full flex-col justify-center gap-2.5 font-ui" aria-label={region ? "Result" : undefined}>
  <div class="flex items-center gap-6">
    {#if main}
      <b class="font-mono text-[52px] leading-none font-semibold text-ink tabular-nums"
        >{Math.round(main.value)}<span class="ml-1 text-2xl text-sub">{MEASURE[main.kind].unit()}</span></b
      >
      <span class="w-56 flex-none max-md:w-28"><ResultScale m={main} color={MEASURE[main.kind].bar} /></span>
      <span class="flex items-center gap-2 whitespace-nowrap">
        <Chip chip={deltaChip(main)} mono />
        <span class="text-sm text-sub max-md:hidden">{against(main)}</span>
      </span>
    {/if}
    <span class="ml-auto flex flex-wrap justify-end gap-2">
      {#each result.changes as c (c.kind)}<Chip chip={changeChip(c)} big />{/each}
    </span>
  </div>
  <div class="flex items-baseline gap-6 whitespace-nowrap max-md:flex-wrap max-md:gap-y-2">
    {#if main}
      <span class="caption {MEASURE[main.kind].color}"
        >{MEASURE[main.kind].label()}{#if main.mark !== undefined}&ensp;·&ensp;{markLabel(main)}{/if}</span
      >
    {/if}
    {#each rest as m (m.kind)}
      <span class="flex items-baseline gap-1.5 max-md:hidden">
        <b class="font-mono text-lg font-semibold text-ink tabular-nums">{Math.round(m.value)}</b>
        <span class="text-sm text-sub">{MEASURE[m.kind].unit()}</span>
        <span class="text-sm {MEASURE[m.kind].color}">{MEASURE[m.kind].label()}</span>
      </span>
    {/each}
    <span class="ml-auto flex items-center gap-6 text-sm font-medium text-sub">
      {#if result.tired}<span>{T.tired}</span>{/if}
      <span class="flex items-center gap-1.5"><kbd class="kbd">tab</kbd>{T.result.next}</span>
    </span>
  </div>
</section>
