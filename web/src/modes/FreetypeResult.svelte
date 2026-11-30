<script lang="ts">
  // A Freetype round's result: steadiness first, against the rounds before it,
  // then speed and accuracy; what the round changed; every word shaded by its
  // speed (red only for a mistake), and why the round's words came.
  // Tab or Enter goes on.
  import { keys } from "../core/route.svelte";
  import { T } from "../core/texts.svelte";
  import Chip from "./Chip.svelte";
  import { changeChip, deltaChip, MEASURE } from "./look";
  import type { RoundResult, WordSpeed } from "./result";

  let { result, done }: { result: RoundResult; done: () => void } = $props();

  const main = $derived(result.measures[0]);
  const rest = $derived(result.measures.slice(1));

  // the bars of the rounds before and this one, scaled to their own spread
  const bars = $derived(main ? [...main.past, main.value] : []);
  const top = $derived(Math.max(...bars, 1));
  const bottom = $derived(Math.min(...bars) * 0.9);
  const barHeight = (v: number) => Math.max(8, ((v - bottom) / Math.max(1, top - bottom)) * 100);

  // the words from slow to fast, by the round's own spread
  const speeds = $derived(result.words.map((w) => w.wpm).filter((v): v is number => v !== null));
  const lo = $derived(Math.min(...speeds));
  const hi = $derived(Math.max(...speeds));
  function wordStyle(w: WordSpeed) {
    if (w.wrong) return "background:var(--bad-soft);color:var(--bad)";
    if (w.wpm === null || hi === lo) return "background:var(--raised)";
    const k = (w.wpm - lo) / (hi - lo); // 0 slow … 1 fast
    if (k > 0.66) return "background:var(--raised)";
    const c = k < 0.33 ? "#e99355" : "#e9c85e";
    return `background:color-mix(in srgb, ${c} 22%, var(--raised));color:var(--ink)`;
  }
  const reasons = $derived(
    [...new Set(result.words.map((w) => w.why).filter(Boolean))].map((w) => {
      const [kind = "", what = ""] = w.split(":");
      return T.result.why[kind]?.(what) ?? "";
    }),
  );
  keys((e) => {
    if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      done();
      return true;
    }
  });
</script>


<section class="enter flex min-h-0 w-full flex-col gap-3" aria-label="Result">
  {#if main}
    <div class="card grid grid-cols-[1.7fr_1px_1fr] gap-6 px-6 py-5 max-md:grid-cols-1">
      <div class="flex flex-col gap-3">
        <span class="flex items-baseline justify-between gap-3">
          <span class="caption {MEASURE[main.kind].color}">{MEASURE[main.kind].label()}</span>
          {#if main.past.length}<span class="text-[15px] font-medium text-sub">{T.result.against(main.past.length)}</span>{/if}
        </span>
        <span class="flex items-baseline gap-3">
          <b class="font-mono text-[56px] leading-none font-semibold"
            >{Math.round(main.value)}<span class="ml-1 text-2xl text-sub">{MEASURE[main.kind].unit()}</span></b
          >
          <Chip chip={deltaChip(main)} mono />
        </span>
        {#if main.past.length}
          <div class="flex h-9 items-end gap-1" role="img" aria-label={T.result.lastRounds}>
            {#each bars as v, i (i)}
              <div class="flex-1 rounded-t-[3px] {i === main.past.length ? 'bg-accent' : 'bg-track'}" style:height="{barHeight(v)}%"></div>
            {/each}
          </div>
        {/if}
      </div>
      <div class="bg-line max-md:hidden"></div>
      <div class="flex flex-col justify-center gap-5">
        {#each rest as m (m.kind)}
          <div class="flex items-baseline justify-between gap-3">
            <span class="caption {MEASURE[m.kind].color}">{MEASURE[m.kind].label()}</span>
            <span class="flex items-baseline gap-2.5">
              <b class="font-mono text-[28px] leading-none font-semibold"
                >{Math.round(m.value)}<span class="ml-1 text-base text-sub">{MEASURE[m.kind].unit()}</span></b
              >
              {#if m.past.length}<Chip chip={deltaChip(m)} mono />{/if}
            </span>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  {#if result.changes.length || result.tired}
    <div class="flex flex-wrap items-center justify-center gap-2.5">
      {#each result.changes as c (c.kind)}<Chip chip={changeChip(c)} />{/each}
      {#if result.tired}<span class="text-[15px] font-medium text-sub">{T.tired}</span>{/if}
    </div>
  {/if}

  <div class="card flex min-h-0 flex-col gap-3 px-5 py-4">
    <div class="flex items-center justify-between">
      <span class="caption text-ink">{T.result.words}</span>
      <span class="flex items-center gap-2 text-[15px] font-medium text-sub"
        >{T.result.slow}<span class="h-2.5 w-24 rounded-full bg-[linear-gradient(90deg,#e99355,#e9c85e,var(--raised))]"></span>{T.result.fast}</span
      >
    </div>
    <p class="flex min-h-0 flex-wrap gap-x-1.5 gap-y-1.5 overflow-y-auto">
      {#each result.words as w, i (i)}
        <span class="rounded-md px-1.5 py-0.5 font-mono text-base" style={wordStyle(w)} title={w.wpm ? `${w.wpm} ${T.live.wpm}` : ""}>{w.word}</span>
      {/each}
    </p>
    {#if reasons.length}
      <div class="flex items-center gap-3 border-t border-line pt-4 text-[15px] font-medium text-sub">
        <span class="caption">{T.result.built}</span><b class="text-ink">{reasons.join(" · ")}</b>
      </div>
    {/if}
  </div>

  <div class="flex items-center justify-center gap-6 text-sm font-medium text-sub">
    <button type="button" class="flex animate-pulse items-center gap-2 text-base font-semibold text-ink" onclick={done}
      ><kbd class="kbd bg-accent text-on-accent">tab</kbd>{T.result.next}</button
    >
    <span class="flex items-center gap-1.5"><kbd class="kbd">esc</kbd>{T.nav.settings.toLowerCase()}</span>
  </div>
</section>
