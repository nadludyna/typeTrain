<script lang="ts">
  // A Learn or Reinforce round's result, where its text stood: the mode's own
  // measure against the rounds before, the other two, and what the round
  // changed. The next round's first letter takes it away (typing/Typing.svelte).
  import { T } from "../core/texts.svelte";
  import Chip from "./Chip.svelte";
  import { changeChip, deltaChip, MEASURE, markLabel } from "./look";
  import type { RoundResult } from "./result";

  let { result }: { result: RoundResult } = $props();

  const main = $derived(result.measures[0]);
  const rest = $derived(result.measures.slice(1));
</script>

<section class="enter flex h-full w-full items-center gap-8 font-ui max-md:gap-5" aria-label="Result">
  {#if main}
    <div class="flex flex-col gap-1.5">
      <span class="caption {MEASURE[main.kind].color}"
        >{MEASURE[main.kind].label()}{#if main.mark !== undefined}&ensp;·&ensp;{markLabel(main)}{/if}</span
      >
      <span class="flex items-baseline gap-3">
        <b class="font-mono text-[44px] leading-none font-semibold text-ink"
          >{Math.round(main.value)}<span class="ml-1 text-xl text-sub">{MEASURE[main.kind].unit()}</span></b
        >
        <Chip chip={deltaChip(main)} mono />
      </span>
    </div>
  {/if}
  {#each rest as m (m.kind)}
    <div class="flex flex-col gap-1.5 self-end pb-0.5 max-md:hidden">
      <span class="caption {MEASURE[m.kind].color}">{MEASURE[m.kind].label()}</span>
      <b class="font-mono text-[22px] leading-none font-semibold text-ink"
        >{Math.round(m.value)}<span class="ml-1 text-sm text-sub">{MEASURE[m.kind].unit()}</span></b
      >
    </div>
  {/each}
  <div class="ml-auto flex flex-col items-end gap-2 text-right">
    {#if result.changes.length}
      <div class="flex flex-wrap justify-end gap-2">
        {#each result.changes as c (c.kind)}<Chip chip={changeChip(c)} />{/each}
      </div>
    {/if}
    <span class="text-sm text-sub">{#if result.tired}{T.tired}&ensp;·&ensp;{/if}{T.result.goOn}</span>
  </div>
</section>
