<script lang="ts">
  // A Learn or Reinforce round's result, in the place of its text and of the
  // row under it. On the left the round as numbers: the mode's own measure
  // big, with its change against the round before, the other two under it,
  // then whether the mode's mark was reached and what the round changed. On
  // the right the round as its words, each in the colour of its speed, slow to
  // fast; a word pointed at shows its own speed, accuracy and time. At the
  // bottom the way on, the same tab chip in every mode. In Learn and Reinforce
  // the next round's first letter also takes it away (typing/Typing.svelte).
  import type { WordSpeed } from "../core/round";
  import { T } from "../core/texts.svelte";
  import Chip from "./Chip.svelte";
  import { changeChip, deltaMark, heat, MEASURE, verdict } from "./look";
  import type { RoundResult } from "./result";

  let { result }: { result: RoundResult } = $props();

  const main = $derived(result.measures[0]);
  const rest = $derived(result.measures.slice(1));
  const change = $derived(main && deltaMark(main));
  const mark = $derived(main?.mark === undefined ? null : verdict(main));
  const color = $derived(heat(result.words.map((w) => w.wpm)));

  // the word pointed at, placed over it inside the words (offsets, so the frame's zoom needs no care)
  let tip = $state<{ w: WordSpeed; x: number; y: number } | null>(null);
  let list = $state<HTMLElement>();
  function point(e: MouseEvent, w: WordSpeed) {
    const el = e.currentTarget;
    if (!(el instanceof HTMLElement) || !list) return;
    tip = { w, x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop - list.scrollTop };
  }
</script>

<section class="enter flex h-full w-full flex-col gap-1 font-ui" aria-label={T.name.result}>
  <div class="flex min-h-0 flex-1 gap-8">
    <div class="flex flex-none flex-col justify-center gap-2">
      {#if main}
        <b class="font-mono text-[56px] leading-none font-semibold whitespace-nowrap text-ink tabular-nums max-md:text-4xl"
          >{Math.round(main.value)}<span class="{main.kind === 'speed' ? 'ml-1' : ''} text-2xl text-sub max-md:text-base">{MEASURE[main.kind].unit()}</span
          >{#if change}<span class="ml-3 text-xl max-md:text-sm {change.color}" title={T.result.against}>{change.text}</span>{/if}</b
        >
      {/if}
      <span class="flex items-baseline gap-5 whitespace-nowrap">
        {#each rest as m (m.kind)}
          <span class="flex items-baseline gap-1.5">
            <!-- a percent sign belongs to its number; a unit in letters stands apart -->
            <b class="font-mono text-lg font-semibold text-ink tabular-nums">{Math.round(m.value)}{#if m.kind !== "speed"}%{/if}</b>
            {#if m.kind === "speed"}<span class="text-sm text-sub">{MEASURE[m.kind].unit()}</span>{/if}
            <span class="text-sm {MEASURE[m.kind].color}">{MEASURE[m.kind].label()}</span>
          </span>
        {/each}
      </span>
      <span class="flex flex-wrap items-center gap-x-3 gap-y-1">
        {#if mark}
          <span class="text-sm font-semibold whitespace-nowrap {mark.reached ? 'text-good-text' : 'text-sub'}"
            >{#if mark.reached}✓&ensp;{/if}{mark.text}</span
          >
        {/if}
        {#each result.changes as c (c.kind)}<Chip chip={changeChip(c)} />{/each}
        {#if result.tired}<span class="text-sm font-medium text-sub">{T.tired}</span>{/if}
      </span>
    </div>
    <!-- the round as its words; a phone has no room for them, and nothing to point with -->
    <div class="relative min-w-0 flex-1 pl-4 max-md:hidden">
      <p bind:this={list} class="flex max-h-full flex-wrap content-start gap-x-3 overflow-y-auto font-mono text-base leading-[1.6] font-semibold" onscroll={() => (tip = null)}>
        {#each result.words as w, i (i)}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <span
            class="cursor-default rounded-md hover:bg-raised {color(w.wpm)} {w.acc < 100 ? 'underline decoration-bad decoration-wavy underline-offset-4' : ''}"
            onmouseenter={(e) => point(e, w)}
            onmouseleave={() => (tip = null)}>{w.word}</span
          >
        {/each}
      </p>
      {#if tip}
        <span
          class="pointer-events-none absolute z-10 flex -translate-x-1/2 -translate-y-full gap-4 rounded-lg bg-raised px-3 py-2 font-mono text-sm whitespace-nowrap shadow-[0_8px_24px_rgb(0_0_0/.45)]"
          style:left="{tip.x}px"
          style:top="{tip.y - 6}px"
          role="tooltip"
        >
          <span><b class="text-ink">{tip.w.wpm ?? "–"}</b> <span class="text-sub">{T.live.wpm}</span></span>
          <span><b class={tip.w.acc < 100 ? "text-bad" : "text-good-text"}>{tip.w.acc}%</b> <span class="text-sub">{T.result.accuracy}</span></span>
          <span><b class="text-ink">{(tip.w.ms / 1000).toFixed(2)}</b> <span class="text-sub">{T.live.seconds}</span></span>
        </span>
      {/if}
    </div>
  </div>
  <span class="flex flex-none items-center justify-center gap-1.5 text-sm font-medium text-sub"><kbd class="kbd">tab</kbd>{T.result.next}</span>
</section>
