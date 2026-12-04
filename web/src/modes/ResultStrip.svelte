<script lang="ts">
  // A Learn or Reinforce round's result, in the place of its text and of the
  // row under it. On the left the round as numbers: the mode's own measure
  // big, with its change against the round before, the other two under it,
  // then whether Learn's mark was reached and what the round changed. On
  // the right the round as its words, each in the colour of its speed, slow to
  // fast; a word pointed at shows its own speed, accuracy and time. The weak
  // letter pairs the round typed stand with the numbers, on the left: each
  // with its time in the round and its change against its time before. The way on
  // stands under the block (typing/Typing.svelte); in Learn and Reinforce the
  // next round's first letter also takes the result away.
  import type { WordSpeed } from "../core/round";
  import { T } from "../core/texts.svelte";
  import Chip from "./Chip.svelte";
  import { changeChip, deltaMark, heat, MEASURE, pairMark, verdict } from "./look";
  import type { RoundResult } from "./result";

  let { result }: { result: RoundResult } = $props();

  const main = $derived(result.measures[0]);
  // three rows on the left, as the words have three lines: the other two measures share a row when the weak pairs
  // take the third, and have a row each when there are none
  const rows = $derived(result.pairs.length ? [result.measures.slice(1)] : result.measures.slice(1).map((m) => [m]));
  const change = $derived(main && deltaMark(main));
  // Reinforce marks its goal on its own line, at the goal (ReinforceBar)
  const mark = $derived(main?.kind === "accuracy" && main.mark !== undefined ? verdict(main) : null);
  const color = $derived(heat(result.words.map((w) => w.wpm)));

  // the word pointed at, placed over it inside the words (offsets, so the frame's zoom needs no care)
  let tip = $state<{ w: WordSpeed; x: number; y: number } | null>(null);
  let list = $state<HTMLElement>();
  function point(e: MouseEvent, w: WordSpeed) {
    const el = e.currentTarget;
    if (!(el instanceof HTMLElement) || !list) return;
    tip = { w, x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop - list.scrollTop };
  }
  import { tip as about } from "../ui/tip";
</script>

<section class="enter flex h-full w-full flex-col font-ui" aria-label={T.name.result}>
  <!-- the two sides stand on the same lines: the rows of numbers are one step apart, and the words' lines keep that
       step, the first on the big number's line, each next one on the next row's -->
  <div class="flex min-h-0 items-stretch gap-8">
    <div class="flex flex-none flex-col">
      {#if main}
        <b class="h-[63px] font-mono text-[56px] leading-none font-semibold whitespace-nowrap text-ink tabular-nums max-md:text-4xl"
          >{Math.round(main.value)}<span class="{main.kind === 'speed' ? 'ml-1' : ''} text-2xl text-sub max-md:text-base">{MEASURE[main.kind].unit()}</span
          >{#if change}<span class="ml-3 text-xl max-md:text-sm {change.color}" use:about={T.result.against}>{change.text}</span>{/if}<!-- Learn's
          mark, beside the accuracy it is the mark of, in the words of the ring under the text -->{#if mark}<span
              class="ml-4 font-ui text-sm font-normal text-sub"
              >{#if mark.reached}<span class="mr-1.5 text-base font-semibold text-good-text" role="img" aria-label={T.result.markReached}>✓</span
                >{/if}{mark.text}</span
            >{/if}</b
        >
      {/if}
      {#each rows as row, i (i)}
        <span class="flex h-9 items-baseline gap-x-5 leading-9 whitespace-nowrap">
          {#each row as m (m.kind)}
            <span class="flex items-baseline gap-1.5">
              <!-- a percent sign belongs to its number; a unit in letters stands apart -->
              <b class="font-mono text-lg font-semibold text-ink tabular-nums">{Math.round(m.value)}{#if m.kind !== "speed"}%{/if}</b>
              {#if m.kind === "speed"}<span class="text-sm text-sub">{MEASURE[m.kind].unit()}</span>{/if}
              <span class="text-sm {MEASURE[m.kind].color}">{MEASURE[m.kind].label()}</span>
            </span>
          {/each}
          {#if i === rows.length - 1}
            {#each result.changes as c (c.kind)}<Chip chip={changeChip(c)} />{/each}
            {#if result.tired}<span class="text-sm font-medium text-sub">{T.tired}</span>{/if}
          {/if}
        </span>
      {/each}
      <!-- the weak pairs the round typed, with the round's other numbers: each pair, its time in the round, and its
           change against its time before -->
      {#if result.pairs.length}
        <span class="relative top-0.5 flex h-9 items-baseline gap-4 leading-9 whitespace-nowrap" use:about={T.result.against}>
          <span class="caption text-xs text-dim">{T.result.pairs}</span>
          {#each result.pairs as p (p.pair)}
            {@const moved = pairMark(p)}
            <span class="flex items-baseline gap-1.5"
              ><b class="rounded-md bg-raised px-1.5 py-0.5 font-mono text-[15px] leading-5 text-ink">{p.pair}</b><span class="font-mono text-sm text-sub tabular-nums"
                >{Math.round(p.now)}</span
              >{#if moved}<span class="font-mono text-sm font-semibold {moved.color}">{moved.text}</span>{/if}</span
            >
          {/each}
        </span>
      {/if}
    </div>
    <!-- the round as its words; a phone has no room for them, and nothing to point with -->
    <div class="relative min-w-0 flex-1 pl-4 max-md:hidden">
      <p bind:this={list} class="flex max-h-full flex-wrap content-start gap-x-3 overflow-y-auto pt-6 font-mono text-base leading-9 font-semibold" onscroll={() => (tip = null)}>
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
</section>
