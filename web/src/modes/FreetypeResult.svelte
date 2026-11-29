<script lang="ts">
  // A Freetype round's result: accuracy, speed and steadiness, each against
  // your last 10 rounds with this one in the accent; then every word shaded
  // by its speed (red only for a mistake), and why the round's words came.
  // Tab or Enter goes on.
  import { keys } from "../core/route.svelte";
  import type { Round } from "../core/api-types";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import type { Shown } from "./source";

  let { result, done }: { result: Shown; done: () => void } = $props();

  // the store already holds this round as the last one
  const before = $derived((app.freetype?.history.rounds ?? []).slice(-11, -1));
  const avg = (vs: number[]) => (vs.length ? vs.reduce((s, v) => s + v, 0) / vs.length : null);

  type Stat = { label: string; color: string; value: number; unit: string; past: number[] };
  const stats = $derived.by((): Stat[] => {
    const of = (f: (r: Round) => number | null | undefined) => before.map(f).filter((v): v is number => typeof v === "number");
    const list: Stat[] = [
      { label: T.result.accuracy, color: "#69c27e", value: result.accuracy, unit: "%", past: of((r) => r.accuracy) },
      { label: T.result.speed, color: "#e9c85e", value: result.wpm, unit: T.live.wpm, past: of((r) => r.wpm) },
    ];
    if (result.consistency !== null)
      list.push({ label: T.result.steadiness, color: "#5db2f7", value: result.consistency, unit: "%", past: of((r) => r.consistency) });
    return list;
  });

  function chip(s: Stat) {
    const a = avg(s.past);
    if (s.label === T.result.speed && result.best) return { text: T.result.best, tone: "gold" };
    if (a === null) return { text: T.result.first, tone: "flat" };
    const d = Math.round(s.value - a);
    if (d === 0) return { text: T.result.same, tone: "flat" };
    return { text: d > 0 ? `+${d}` : `${d}`, tone: d > 0 ? "up" : "down" };
  }
  const TONE: Record<string, string> = {
    up: "bg-good/15 text-good",
    down: "bg-bad-soft text-bad",
    flat: "bg-raised text-sub",
    gold: "bg-accent/15 text-accent-text",
  };

  // the words from slow to fast, by the round's own spread
  const speeds = $derived(result.words.map((w) => w.wpm).filter((v): v is number => v !== null));
  const lo = $derived(Math.min(...speeds));
  const hi = $derived(Math.max(...speeds));
  function wordStyle(w: Shown["words"][number]) {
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
  {#if before.length}<p class="text-center text-[15px] font-medium text-sub">{T.result.against(before.length)}</p>{/if}
  <div class="grid grid-cols-3 gap-4 max-md:grid-cols-1">
    {#each stats as s (s.label)}
      {@const c = chip(s)}
      {@const top = Math.max(s.value, ...s.past, 1)}
      {@const bottom = Math.min(s.value, ...s.past) * 0.9}
      <div class="card flex flex-col items-center gap-2 p-4 text-center">
        <span class="caption" style:color={s.color}>{s.label}</span>
        <span class="flex flex-wrap items-baseline justify-center gap-x-2.5 gap-y-1.5">
          <b class="font-mono text-[44px] leading-none font-semibold">{Math.round(s.value)}<span class="ml-1 text-xl text-sub">{s.unit}</span></b>
          <span class="rounded-[7px] px-2.5 py-0.5 font-mono text-[15px] font-semibold {TONE[c.tone]}">{c.text}</span>
        </span>
        {#if s.past.length}
          <div class="flex h-8 items-end gap-1 self-stretch" role="img" aria-label={T.result.lastRounds}>
            {#each [...s.past, s.value] as v, i (i)}
              <div
                class="flex-1 rounded-t-[3px] {i === s.past.length ? 'bg-accent' : 'bg-track'}"
                style:height="{Math.max(8, ((v - bottom) / Math.max(1, top - bottom)) * 100)}%"
              ></div>
            {/each}
          </div>
        {/if}
      </div>
    {/each}
  </div>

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
