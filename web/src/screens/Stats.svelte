<script lang="ts">
  // The stats of the mode you are in, over the typing screen, read top down as three questions. Where am I: the
  // mode's path as a line of stations (Learn's letters, Reinforce's word levels) with the train at mine. Am I
  // getting better: the mode's own measure round by round, against the line to reach. What holds me back: the
  // board coloured by how right each key is, and the mode's weakest spots beside it. And how much of it there was:
  // the days typed as a calendar, with the numbers of the whole practice in one row. Nothing to press: Esc, ~ or
  // Tab goes back to the round; a round on the line and a day of the calendar say more when pointed at.
  import { fit } from "../ui/fit";
  import { layer, Rank } from "../core/route.svelte";
  import type { Round } from "../core/api-types";
  import { fingerColor } from "../core/keys";
  import { app, type Mode } from "../core/state.svelte";
  import { clock, saved } from "../core/today";
  import { type Part, T } from "../core/texts.svelte";
  import { learnTarget } from "../modes/learn";
  import LetterTile from "../modes/LetterTile.svelte";
  import Keyboard from "../typing/Keyboard.svelte";
  import Engine from "../ui/Engine.svelte";
  import Gauge from "../ui/Gauge.svelte";
  import { tip } from "../ui/tip";
  import { calendar } from "./days";
  import { trendChart } from "./trend";

  let { mode }: { mode: Mode } = $props();

  const W = 1080; // the line's field, in its own units: the page scales it to the room
  const H = 132;
  const LATELY = 10; // the number shown is the mean of this many last rounds, its change is against as many before
  const WEAKEST = 3; // how many of the weakest letters are named
  const SLOWEST = 3; // and of the slowest pairs: a pair's time takes more room than a letter's share
  const WEEKS = 26; // the calendar's columns: half a year of days
  // a day's shades, from nothing typed to the day's goal reached
  const SHADES = [0, 36, 56, 78, 100].map((p) => `color-mix(in srgb, var(--day) ${p}%, var(--track))`);

  const history = $derived(mode === "learn" ? app.learn?.history : app.reinforce?.history);
  const empty = $derived(!history || history.count === 0);
  const rounds = $derived([...(history?.rounds ?? [])].reverse()); // oldest first
  const day = (r: Round) => new Date(r.finishedAt).toLocaleDateString(app.lang, { day: "numeric", month: "short" });

  // Learn's path: the letters in the order they open
  const learn = $derived(app.learn);
  // the letter that holds the next one back and the line it must reach, as on the line under the text
  const target = $derived(mode === "learn" ? learnTarget() : null);
  const focused = $derived(target?.letter);
  const waiting = $derived(target?.next);
  // Reinforce's path: the word levels, the rounds at the goal's speed that open the next one
  const reinforce = $derived(mode === "reinforce" ? app.reinforce : null);
  const nextWords = $derived(reinforce?.wordLevels[app.level]);

  // the board: open letters by how right they are; the marked key and the keys hit instead of it
  const letters = $derived(mode === "learn" ? (learn?.letters ?? []) : (app.reinforce?.letters ?? []));
  const heat = $derived(Object.fromEntries(letters.filter((l) => l.open && l.count > 0).map((l) => [l.char, Math.round(l.level)])));
  const mark = $derived(focused?.char ?? "");
  const slips = $derived(
    Object.fromEntries((mode === "learn" ? (learn?.confusions ?? []) : []).filter((c) => c.want === mark).map((c) => [c.typed, c.n])),
  );
  const mostSlips = $derived(Math.max(0, ...Object.values(slips)));

  const avg = (vs: number[]) => (vs.length ? vs.reduce((s, v) => s + v, 0) / vs.length : 0);
  /** measure is one number over the rounds: what it is lately and how that changed. */
  function measure(label: string, color: string, unit: string, f: (r: Round) => number) {
    const vs = rounds.map(f);
    const now = avg(vs.slice(-LATELY));
    const before = vs.length > LATELY ? avg(vs.slice(-2 * LATELY, -LATELY)) : null;
    const d = before === null ? 0 : Math.round(now - before);
    return {
      label,
      color,
      unit,
      values: vs,
      now: Math.round(now),
      chip: d > 0 ? T.stats.up(d) : d < 0 ? T.stats.down(d) : T.stats.steady,
      tone: d > 0 ? "bg-good/15 text-good-text" : d < 0 ? "bg-bad-soft text-bad" : "bg-raised text-sub",
    };
  }
  const accuracy = $derived(measure(T.result.accuracy, "var(--good-text)", "%", (r) => r.accuracy));
  const speed = $derived(measure(T.result.speed, "var(--accent-text)", T.live.wpm, (r) => r.wpm));
  // the mode's own measure is the big one, with the line; the other stands small under it
  const main = $derived(mode === "learn" ? accuracy : speed);
  const other = $derived(mode === "learn" ? speed : accuracy);
  const trend = $derived(
    trendChart(
      rounds.map((r, n) => ({ value: main.values[n] ?? 0, day: day(r) })),
      W,
      H,
      mode === "learn" ? { step: 5, most: 100, mark: learn?.mastery } : { step: 10, mark: reinforce?.goal },
    ),
  );
  const last = $derived(trend?.points.at(-1));
  const best = $derived(trend?.points.find((p) => p.best));

  // what holds the typist back, worst first: Learn's least right open letters, Reinforce's slowest pairs
  const weak = $derived.by(() => {
    if (mode === "learn") {
      const open = (learn?.letters ?? []).filter((l) => l.open && l.count > 0);
      return [...open]
        .sort((a, b) => a.level - b.level)
        .slice(0, WEAKEST)
        .map((l) => ({ name: l.char, value: `${Math.round(l.level)}%`, color: fingerColor(l.char) }));
    }
    return (reinforce?.pairs ?? [])
      .slice(0, SLOWEST)
      .map((p) => ({ name: p.pair, value: `${Math.round(p.cost)} ${T.live.ms}`, color: "" }));
  });

  // how much was typed, in both modes together: the days as a calendar, and its numbers in one row
  const both = $derived([app.learn, app.reinforce].flatMap((s) => (s ? [s.history] : [])));
  const days = $derived(calendar(both.flatMap((h) => h.typed), new Date(), WEEKS, app.goal * 60));
  const today = $derived(days.days.findLast((d) => !d.ahead));
  const date = (d: Date) => d.toLocaleDateString(app.lang, { day: "numeric", month: "short" });
  // the numbers, in one row: the mode's own measure first, in its colour; under each, what moved or what today added
  const tiles = $derived.by(() => {
    const all = both.reduce((n, h) => n + h.all, 0);
    const minutes = both.reduce((n, h) => n + h.seconds, 0) / 60;
    const now = saved();
    const quiet = "text-sub";
    const of = (m: typeof main, own: boolean) => ({
      label: m.label,
      color: own ? m.color : "var(--dim)",
      value: `${m.now}`,
      unit: m.unit,
      note: m.chip,
      tone: m.tone.replace(/bg-\S+ ?/, ""),
    });
    return [
      of(main, true),
      of(other, false),
      { label: T.footer.rounds(all), color: "var(--dim)", value: `${all}`, unit: "", note: `${now.rounds} ${T.footer.today}`, tone: quiet },
      {
        label: T.result.time,
        color: "var(--dim)",
        value: minutes < 100 ? `${Math.round(minutes)}` : (minutes / 60).toFixed(1),
        unit: minutes < 100 ? T.stats.min : T.stats.hours,
        note: `${clock(now.seconds)} ${T.footer.today}`,
        tone: quiet,
      },
      { label: T.stats.days(days.typed), color: "var(--dim)", value: `${days.typed}`, unit: "", note: `${days.row} ${T.stats.inRow}`, tone: quiet },
    ];
  });

  // the round of the line the pointer is over: its number and its day stand by its point
  let pointed = $state<number | null>(null);
  const shown = $derived(pointed === null ? null : trend?.points[pointed]);
  function point(node: HTMLElement) {
    const over = (e: PointerEvent) => {
      const box = node.getBoundingClientRect();
      const x = ((e.clientX - box.left) / box.width) * W;
      const points = trend?.points ?? [];
      pointed = points.length ? points.reduce((near, p, n) => (Math.abs(p.x - x) < Math.abs((points[near]?.x ?? 0) - x) ? n : near), 0) : null;
    };
    const gone = () => (pointed = null);
    node.addEventListener("pointermove", over);
    node.addEventListener("pointerleave", gone);
    return {
      destroy() {
        node.removeEventListener("pointermove", over);
        node.removeEventListener("pointerleave", gone);
      },
    };
  }

  layer(Rank.stats, (e) => {
    if (e.key === "Escape" || e.code === "Backquote" || e.key === "Tab") {
      e.preventDefault();
      app.statsOpen = false;
    }
  });
</script>

<!-- a text with its letters in tiles: the open letter in its finger's colour, the waiting one outlined -->
{#snippet text(parts: Part[])}
  {#each parts as p, i (i)}{#if p.letter}{@const char = p.text.toLowerCase()}<LetterTile
        {char}
        state={char === focused?.char ? "open" : "next"}
        class="mx-[0.1em] inline-grid h-[1.2em] min-w-[1.2em] rounded-[0.28em] align-[-0.1em] text-[0.85em] leading-none"
      />{:else}{p.text}{/if}{/each}
{/snippet}

<!-- the big number of the path, with its name and what stands beside it -->
{#snippet where(big: string, name: string, beside: string)}
  <div class="flex items-end gap-3.5">
    <b class="font-mono text-[76px] leading-[0.78] font-semibold max-md:text-[52px]">{big}</b>
    <span class="flex flex-col gap-2 pb-px">
      <span class="caption text-accent-text">{name}</span>
      <span class="font-mono text-lg leading-none text-sub">{beside}</span>
    </span>
  </div>
{/snippet}

<!-- how many times Learn was finished and restarted: only once there is something to count, a restart with no round after it too -->
{#snippet times()}
  {#if mode === "learn" && learn && (learn.finished || learn.restarts)}
    <p class="text-sm font-medium text-sub">
      {[learn.finished ? T.stats.finished(learn.finished) : "", learn.restarts ? T.stats.restarts(learn.restarts) : ""].filter(Boolean).join(" · ")}
    </p>
  {/if}
{/snippet}

<!-- scaled, whole, to the room between the header and the footer, as a typing screen is: a short laptop sees all of it -->
<section use:fit={true} class="enter flex w-full max-w-[1136px] flex-col gap-7 max-md:gap-8 {empty ? 'self-center' : 'self-start'}" aria-label="{T.nav[mode]} {T.nav.stats}">
  {#if empty}
    <!-- nothing typed yet: the engine waits, in the middle of the room -->
    <div class="flex flex-col items-center gap-5 py-16 text-center">
      <Engine class="h-[52px] w-[62px] opacity-60" />
      <p class="text-lg font-medium text-balance text-sub">{T.stats.none}</p>
      {@render times()}
    </div>
  {:else}
    <!-- 1. Where I am: the path, the train at my station. -->
    <div class="flex flex-col gap-3">
      <div class="flex items-end justify-between gap-8 max-md:flex-col max-md:items-start max-md:gap-4">
        {#if mode === "learn" && learn}
          {@render where(`${learn.unlocked}`, T.stats.letters, `/ ${learn.letters.length}`)}
          <div class="flex items-center gap-4">
            <p class="max-w-[440px] text-right text-[17px] leading-snug font-medium text-balance text-sub max-md:text-left max-md:text-sm">
              {#if target && focused && waiting}{@render text(T.stats.tiled.bring(focused.char, target.line, waiting.char))}{:else}{T.stats.allOpen}. {T.stats.toReinforce}{/if}
            </p>
            {#if target && focused}
              <Gauge letter={focused.char} value={focused.level} mark={target.line} color={fingerColor(focused.char)} size={64} />
            {/if}
          </div>
        {:else if reinforce}
          {@render where(T.words(reinforce.wordLevels[app.level - 1] ?? 0), T.level.label, `${T.goal.label.toLowerCase()} ${T.goal.wpm(reinforce.goal)}`)}
          <p class="max-w-[520px] text-right text-[17px] leading-snug font-medium text-balance text-sub max-md:text-left max-md:text-sm">
            {nextWords ? T.toNext(Math.max(0, reinforce.standing.passesUp - reinforce.standing.passes), T.words(nextWords)) : T.stats.topLevel}
          </p>
        {/if}
      </div>
      <!-- the stations stand on a rail (Learn's letters on it, Reinforce's levels along it); a phone has no room for a line of them, so they wrap there and the rail and the train go -->
      <div class="relative flex items-end justify-between gap-1 pt-10 max-md:flex-wrap max-md:justify-start max-md:gap-1.5 max-md:pt-0 {mode === 'learn' ? 'mb-2' : ''}">
        <span class="absolute inset-x-0 h-0.5 rounded-full bg-track max-md:hidden {mode === 'learn' ? '-bottom-2' : 'bottom-[15px]'}"></span>
        {#if mode === "learn" && learn}
          {#each learn.letters as l, i (l.char)}
            <span class="relative">
              {#if l.char === (focused?.char ?? learn.letters.at(-1)?.char)}<Engine class="absolute bottom-full left-1/2 mb-1 h-8 w-[38px] -translate-x-1/2 max-md:hidden" />{/if}
              <LetterTile
                char={l.char}
                state={l.open ? "open" : i === learn.unlocked ? "next" : "later"}
                class="grid size-8 rounded-lg text-[15px] max-md:size-[22px] max-md:rounded-[7px] max-md:text-xs"
                about={l.open ? T.letter.accuracy(Math.round(l.level)) : i === learn.unlocked ? T.letter.next : undefined}
              />
            </span>
          {/each}
        {:else if reinforce}
          {#each reinforce.wordLevels as words, i (words)}
            {@const at = i + 1 === app.level}
            <span
              class="relative grid h-8 min-w-16 place-items-center rounded-lg px-3 font-mono text-[15px] font-semibold {at
                ? 'bg-accent text-on-accent'
                : i + 1 < app.level
                  ? 'bg-surface text-accent-text shadow-[inset_0_0_0_1px_var(--color-accent-edge)]'
                  : 'bg-raised text-dim'}"
            >
              {#if at}<Engine class="absolute bottom-full left-1/2 mb-1 h-8 w-[38px] -translate-x-1/2 max-md:hidden" />{/if}
              {T.words(words)}
            </span>
            <!-- between my level and the next: the rounds at the goal's speed, of those the next one takes -->
            {#if at && nextWords}
              <span
                class="relative flex h-8 items-center gap-2 bg-paper px-3 max-md:px-1"
                role="img"
                aria-label={T.standing(reinforce.standing.passes, reinforce.standing.passesUp)}
              >
                {#each Array(reinforce.standing.passesUp) as _, n (n)}
                  <span class="size-2.5 rounded-full {n < reinforce.standing.passes ? 'bg-accent' : 'bg-track'}"></span>
                {/each}
              </span>
            {/if}
          {/each}
        {/if}
      </div>
      <span class="self-end">{@render times()}</span>
    </div>

    <!-- 2. The numbers, all in one row: the mode's own measure first, then the other one and how much was typed. -->
    <div class="grid grid-cols-5 gap-3 max-md:grid-cols-2">
      {#each tiles as t (t.label)}
        <div class="flex flex-col items-start gap-2 rounded-xl bg-surface px-4 py-3.5 max-md:first:col-span-2">
          <span class="caption text-xs" style:color={t.color}>{t.label}</span>
          <b class="font-mono text-[34px] leading-none font-semibold whitespace-nowrap">{t.value}<span class="ml-1.5 text-sm text-sub">{t.unit}</span></b>
          <span class="font-mono text-[13px] leading-none font-medium whitespace-nowrap {t.tone}">{t.note}</span>
        </div>
      {/each}
    </div>

    <!-- 3. Am I getting better: the mode's measure round by round, against the line to reach. -->
    {#if trend}
      <div class="flex flex-col gap-3">
        <div class="flex items-center justify-between gap-4 pl-[44px] max-md:justify-end">
          <span class="caption text-xs max-md:hidden" style:color={main.color}>{main.label} · <span class="text-dim">{T.stats.byRound}</span></span>
          <span class="flex items-center gap-5 text-xs text-sub">
            <span class="flex items-center gap-1.5"><span class="size-2 rounded-full bg-clean"></span>{T.stats.record}</span>
            {#if trend.mark !== null}<span class="flex items-center gap-1.5"
                ><span class="w-4 border-t border-dashed border-dim"></span><span class="lowercase">{mode === "learn" ? T.stats.mark : T.goal.label}</span></span
              >{/if}
          </span>
        </div>
        <div class="grid grid-cols-[32px_1fr] gap-x-3">
          <div class="relative font-mono text-xs text-dim" aria-hidden="true">
            {#each trend.ticks as t (t.value)}<span class="absolute right-0 -translate-y-1/2 leading-none" style:top="{(t.y / H) * 100}%">{t.value}</span>{/each}
          </div>
          <div class="relative max-md:!aspect-[5/2]" style:aspect-ratio="{W} / {H}" use:point>
            <svg viewBox="0 0 {W} {H}" preserveAspectRatio="none" class="absolute inset-0 size-full overflow-visible" aria-hidden="true">
              <defs
                ><linearGradient id="trend-line" x1="0" y1="0" x2="0" y2="1"
                  ><stop offset="0" stop-color={main.color} stop-opacity="0.2" /><stop offset="1" stop-color={main.color} stop-opacity="0" /></linearGradient
                ></defs
              >
              {#each trend.ticks as t (t.value)}<line x1="0" x2={W} y1={t.y} y2={t.y} stroke="var(--line)" />{/each}
              {#each trend.days.slice(1) as d (d.x)}<line x1={d.x} x2={d.x} y1="0" y2={H} stroke="var(--line)" />{/each}
              {#if trend.mark !== null}<line x1="0" x2={W} y1={trend.mark} y2={trend.mark} stroke="var(--dim)" stroke-dasharray="3 5" />{/if}
              <g class="rise">
                <path d={trend.area} fill="url(#trend-line)" />
                <path d={trend.line} fill="none" stroke={main.color} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />
              </g>
              {#if shown}<line x1={shown.x} x2={shown.x} y1="0" y2={H} stroke="var(--dim)" />{/if}
            </svg>
            <!-- the marked rounds are dots of the page, not of the drawing: they stay round where the line is stretched -->
            {#each [{ p: best, color: "var(--clean)" }, { p: last === best ? undefined : last, color: "var(--ink)" }, { p: shown, color: main.color }] as dot, n (n)}
              {#if dot.p}<span
                  class="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full shadow-[0_0_0_2px_var(--paper)]"
                  style:left="{(dot.p.x / W) * 100}%"
                  style:top="{(dot.p.y / H) * 100}%"
                  style:background={dot.color}
                ></span>{/if}
            {/each}
            {#if shown}
              <span
                class="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-raised px-2.5 py-1 font-mono text-[13px] font-semibold whitespace-nowrap shadow-[0_8px_24px_rgb(0_0_0/.3)]"
                style:left="{(shown.x / W) * 100}%"
                style:top="calc({(shown.y / H) * 100}% - 10px)"
                >{Math.round(shown.value)}<span class="ml-1 text-sub">{main.unit}</span><span class="ml-2 font-normal text-dim">{shown.day}</span></span
              >
            {/if}
          </div>
          <div class="relative col-start-2 mt-2 h-4 font-mono text-xs text-dim max-md:hidden" aria-hidden="true">
            {#each trend.days as d (d.x)}<span class="absolute whitespace-nowrap" style:left="{(d.x / W) * 100}%">{d.label}</span>{/each}
          </div>
          <!-- a phone has room for the two ends only -->
          <div class="col-start-2 mt-2 hidden justify-between font-mono text-xs text-dim max-md:flex" aria-hidden="true">
            <span>{trend.points[0]?.day}</span><span>{last?.day}</span>
          </div>
        </div>
      </div>
    {/if}

    <!-- 4. What holds me back, and how much of it there was: the letters' keys by accuracy, and the days typed with the weakest spots under them. Two halves. -->
    <div class="grid grid-cols-2 items-start gap-10 max-md:grid-cols-1 max-md:gap-8">
      {#if app.layout}
        <div class="flex flex-col gap-3">
          <div class="flex items-center justify-between gap-4">
            <span class="caption text-xs text-dim">{T.stats.byKey}</span>
            <span class="flex items-center gap-2 font-mono text-xs text-sub">
              80% <span class="h-2 w-[90px] rounded-full bg-[linear-gradient(90deg,#f28885,#e99355,#e9c85e,#98b958,#69c27e)]"></span> 98%
            </span>
          </div>
          <div class="h-[211px] w-[548px] max-md:hidden">
            <div class="w-[609px] origin-top-left scale-[.9]"><Keyboard layout={app.layout} {heat} {mark} {slips} lettersOnly showPct={false} /></div>
          </div>
          <div class="hidden h-[125px] w-[326px] self-center max-md:block">
            <div class="w-[609px] origin-top-left scale-[.535]"><Keyboard layout={app.layout} {heat} {mark} {slips} lettersOnly showPct={false} /></div>
          </div>
          {#if mostSlips}
            <span class="flex items-center gap-2.5 self-center text-[15px] font-medium text-sub">
              <span class="grid h-6 min-w-6 place-items-center rounded-full bg-[#f28885] px-1.5 font-mono text-[13px] font-bold text-on-accent">{mostSlips}</span>
              {T.stats.slips(mark, mostSlips)}
            </span>
          {/if}
        </div>
      {/if}
      <div class="flex min-w-0 flex-col gap-4">
        <!-- the days typed: a column a week, Monday on top, the brighter the more of the day's goal was typed -->
        <div class="flex flex-col gap-3">
          <div class="flex items-center justify-between gap-4">
            <span class="caption text-xs text-dim">{T.stats.typing}</span>
            <span class="flex gap-[3px]" aria-hidden="true">
              {#each SHADES as shade (shade)}<span class="size-2.5 rounded-[3px]" style:background={shade}></span>{/each}
            </span>
          </div>
          <div class="grid grid-flow-col grid-rows-7 gap-[3px]" style:grid-template-columns="repeat({WEEKS}, minmax(0, 1fr))">
            {#each days.days as d (d.date.getTime())}
              <span
                class="aspect-square rounded-[4px] {d.ahead ? 'invisible' : ''} {d === today ? 'shadow-[0_0_0_1.5px_var(--sub)]' : ''}"
                style:background={SHADES[d.shade]}
                use:tip={d.ahead ? undefined : d.rounds ? `${date(d.date)} · ${d.rounds} ${T.footer.rounds(d.rounds)} · ${clock(d.seconds)}` : date(d.date)}
              ></span>
            {/each}
          </div>
          <div class="relative h-3.5 font-mono text-xs leading-none text-dim" aria-hidden="true">
            {#each days.months.filter((m) => m.week < WEEKS - 1) as m (m.week)}
              <span class="absolute" style:left="{(m.week / WEEKS) * 100}%">{m.date.toLocaleDateString(app.lang, { month: "short" })}</span>
            {/each}
          </div>
        </div>
        {#if weak.length}
          <div class="flex items-center gap-2 max-md:flex-col max-md:items-stretch max-md:gap-3">
            <span class="caption mr-2 text-xs text-dim">{mode === "learn" ? T.stats.weakest : T.stats.slowPairs}</span>
            <div class="flex flex-1 gap-2">
              {#each weak as w (w.name)}
                <span class="flex h-8 flex-1 items-center justify-between gap-2 rounded-lg bg-surface px-2.5 font-mono whitespace-nowrap">
                  <b class="flex items-center gap-1.5 text-sm uppercase"
                    >{#if w.color}<span class="size-2 rounded-full" style:background={w.color}></span>{/if}{w.name}</b
                  >
                  <span class="text-[13px] text-sub">{w.value}</span>
                </span>
              {/each}
            </div>
          </div>
        {/if}
      </div>
    </div>
  {/if}
</section>

<style>
  .rise {
    transform-origin: 0 100%;
    transform-box: fill-box;
    animation: rise 420ms var(--ease) backwards;
  }
  @keyframes rise {
    from {
      transform: scaleY(0.2);
      opacity: 0;
    }
  }
</style>
