<script lang="ts">
  // The stats of the mode you are in, over the typing screen. One next step
  // on top with the one button that takes it; then the board coloured by how
  // right each letter is, with the keys hit instead of the marked one; then
  // each number with its last 20 rounds beside it. Tab or the button goes
  // back to typing, Esc or ~ closes.
  import { fit } from "../ui/fit";
  import { layer, Rank } from "../core/route.svelte";
  import type { Round } from "../core/api-types";
  import { fingerColor } from "../core/keys";
  import { app, type Mode } from "../core/state.svelte";
  import { type Part, T } from "../core/texts.svelte";
  import { learnTarget } from "../modes/learn";
  import LetterTile from "../modes/LetterTile.svelte";
  import Keyboard from "../typing/Keyboard.svelte";
  import Gauge from "../ui/Gauge.svelte";

  let { mode }: { mode: Mode } = $props();

  const history = $derived(mode === "learn" ? app.learn?.history : app.reinforce?.history);
  const rounds = $derived([...(history?.rounds ?? [])].reverse().slice(-20)); // oldest first
  const today = new Date().toDateString();
  const isToday = (r: Round) => new Date(r.finishedAt).toDateString() === today;

  // Learn's road: the letters in the order they open
  const learn = $derived(app.learn);
  // the letter that holds the next one back and the line it must reach, as on the line under the text
  const target = $derived(mode === "learn" ? learnTarget() : null);
  const focused = $derived(target?.letter);
  const waiting = $derived(target?.next);

  // the board: open letters by how right they are; the marked key and the keys hit instead of it
  const letters = $derived(mode === "learn" ? (learn?.letters ?? []) : (app.reinforce?.letters ?? []));
  const heat = $derived(Object.fromEntries(letters.filter((l) => l.open && l.count > 0).map((l) => [l.char, Math.round(l.level)])));
  const mark = $derived(focused?.char ?? "");
  const slips = $derived(
    Object.fromEntries((mode === "learn" ? (learn?.confusions ?? []) : []).filter((c) => c.want === mark).map((c) => [c.typed, c.n])),
  );
  const mostSlips = $derived(Math.max(0, ...Object.values(slips)));

  type Tile = { label: string; color: string; value: string; unit: string; chip: string; tone: string; marks: string[] };
  const avg = (vs: number[]) => (vs.length ? vs.reduce((s, v) => s + v, 0) / vs.length : 0);
  function trend(label: string, color: string, f: (r: Round) => number, unit: string, lo: number): Tile {
    const vs = rounds.map(f);
    const now = avg(vs.slice(-10));
    const before = vs.length > 10 ? avg(vs.slice(-20, -10)) : null;
    const d = before === null ? 0 : Math.round(now - before);
    const top = Math.max(...vs, lo + 1);
    const bottom = Math.min(...vs, lo);
    return {
      label,
      color,
      value: `${Math.round(now)}`,
      unit,
      chip: d > 0 ? T.stats.up(d) : d < 0 ? T.stats.down(d) : T.stats.steady,
      tone: d > 0 ? "up" : d < 0 ? "down" : "flat",
      marks: rounds.map(
        (r, i) =>
          `flex:1;height:${Math.max(6, ((vs[i]! - bottom) / Math.max(1, top - bottom)) * 100)}%;border-radius:2px 2px 0 0;background:${isToday(r) ? "#e9c85e" : `color-mix(in srgb, ${color} 30%, var(--track))`}`,
      ),
    };
  }
  function clean(): Tile {
    const flags = rounds.map((r) => r.accuracy >= 100);
    let streak = 0;
    for (let i = flags.length - 1; i >= 0 && flags[i]; i--) streak++;
    let best = 0;
    let run = 0;
    for (const f of flags) best = Math.max(best, (run = f ? run + 1 : 0));
    return {
      label: T.stats.clean,
      color: "var(--clean)",
      value: `${streak}`,
      unit: "",
      chip: best === 0 ? T.stats.notYet : streak === best ? T.stats.record : T.stats.best(best),
      tone: "gold",
      marks: flags.map(
        (f, i) =>
          `flex:1;align-self:center;height:10px;border-radius:5px;background:${f ? (i >= flags.length - streak ? "var(--clean)" : "color-mix(in srgb, var(--clean) 38%, transparent)") : "var(--track)"}`,
      ),
    };
  }
  const tiles = $derived.by((): Tile[] => {
    const acc = trend(T.result.accuracy, "var(--good-text)", (r) => r.accuracy, "%", 80);
    const wpm = trend(T.result.speed, "var(--accent-text)", (r) => r.wpm, T.live.wpm, 10);
    return mode === "learn" ? [acc, wpm, clean()] : [wpm, acc, clean()];
  });
  const TONE: Record<string, string> = {
    up: "bg-good/15 text-good-text",
    down: "bg-bad-soft text-bad",
    flat: "bg-raised text-sub",
    gold: "bg-clean/15 text-clean",
  };

  // the one next step; Learn's letters stand in tiles, as on its road
  const plain = (text: string): Part[] => [{ text, letter: false }];
  const step = $derived.by(() => {
    if (mode === "learn") {
      if (!target || !focused || !waiting)
        return { title: plain(T.stats.allOpen), sub: plain(T.stats.toReinforce), button: plain(T.nav.reinforce), go: "reinforce" as const };
      const close = target.line - focused.level <= 10;
      return {
        title: close ? T.stats.tiled.oneStep(waiting.char) : T.stats.tiled.isNext(waiting.char),
        sub: T.stats.tiled.bring(focused.char, target.line, waiting.char),
        button: T.stats.tiled.train(focused.char),
        go: null,
      };
    }
    // Reinforce's step shows only with rounds, so its stats are in by then
    const s = app.reinforce;
    if (!s) return { title: [], sub: [], button: plain(T.stats.keepGoing), go: null };
    const next = s.wordLevels[app.level];
    const left = Math.max(0, s.standing.passesUp - s.standing.passes);
    return {
      title: plain(next ? T.toNext(left, T.words(next)) : T.stats.topLevel),
      sub: plain(T.stats.hold(s.goal)),
      button: plain(T.stats.keepGoing),
      go: null,
    };
  });
  function act() {
    app.statsOpen = false;
    if (step.go) app.go(step.go);
  }
  layer(Rank.stats, (e) => {
    if (e.key === "Escape" || e.code === "Backquote" || e.key === "Tab") {
      e.preventDefault();
      if (e.key === "Tab") act();
      else app.statsOpen = false;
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

<!-- how many times Learn was finished and restarted: only once there is something to count -->
{#snippet counts(place: string)}
  {#if learn && (learn.finished || learn.restarts)}
    <p class="text-sm font-medium text-sub {place}">
      {[learn.finished ? T.stats.finished(learn.finished) : "", learn.restarts ? T.stats.restarts(learn.restarts) : ""]
        .filter(Boolean)
        .join(" · ")}
    </p>
  {/if}
{/snippet}

<!-- scaled, whole, to the room between the header and the footer, as a typing screen is: a short laptop sees all of it -->
<section use:fit={true} class="enter grid w-full max-w-[1136px] self-start grid-cols-12 content-start gap-4 max-md:grid-cols-1" aria-label="{T.nav[mode]} {T.nav.stats}">
  {#if !history || history.count === 0}
    <div class="col-span-full flex flex-col items-center gap-4 py-16">
      <p class="text-lg font-medium text-sub">{T.stats.none}</p>
      {#if mode === "learn"}{@render counts("")}{/if}
    </div>
  {:else}
    <!-- 1. Where I am and what I do next: one goal, one button. -->
    <div class="card col-span-full flex flex-col gap-4 px-7 pt-6 pb-5 max-md:px-4">
      <div class="flex items-center gap-6 max-md:flex-wrap max-md:gap-4">
        {#if target && focused}
          <Gauge letter={focused.char} value={focused.level} mark={target.line} color={fingerColor(focused.char)} size={96} />
        {/if}
        <div class="flex flex-col gap-1.5">
          <span class="caption text-accent-text">{T.stats.next[mode]}</span>
          <b class="text-[34px] leading-tight font-bold max-md:text-[22px]">{@render text(step.title)}</b>
          <span class="text-[17px] font-medium text-sub max-md:text-sm">{@render text(step.sub)}</span>
        </div>
        <div class="ml-auto flex flex-col items-center gap-2 max-md:ml-0 max-md:w-full">
          <button type="button" class="primary max-md:w-full" onclick={act}>{@render text(step.button)}</button>
          <kbd class="kbd max-md:hidden">tab</kbd>
        </div>
      </div>
      {#if mode === "learn" && learn}
        <div class="flex items-center gap-4 border-t border-line pt-4">
          <span class="caption max-md:hidden">{T.stats.letters}</span>
          <div class="flex flex-1 flex-wrap justify-between gap-1">
            {#each learn.letters as l, i (l.char)}
              <LetterTile
                char={l.char}
                state={l.open ? "open" : i === learn.unlocked ? "next" : "later"}
                class="grid size-7 rounded-[7px] text-sm max-md:size-[22px] max-md:text-xs"
                title={l.open ? T.letter.accuracy(Math.round(l.level)) : i === learn.unlocked ? T.letter.next : T.letter.later}
              />
            {/each}
          </div>
          <span class="font-mono text-[15px] whitespace-nowrap text-sub"><b class="text-ink">{learn.unlocked}</b> / {learn.letters.length}</span>
        </div>
        <!-- under the letters, not beside them: the row has no room to spare -->
        {@render counts("-mt-2 self-end")}
      {/if}
    </div>

    <!-- 2. Which keys, and where the finger lands instead. -->
    {#if app.layout && Object.keys(heat).length}
      <!-- the scale sits in the card's corner over the board's empty top row, not on a row of its own: the page fits a short laptop -->
      <div class="card relative col-span-8 flex flex-col items-center justify-center gap-4 px-6 pt-12 pb-5 max-md:col-span-full max-md:px-3">
        <div class="absolute top-4 right-6 flex items-center gap-2 font-mono text-[15px] font-semibold text-sub max-md:right-3">
          80% <span class="h-2.5 w-[120px] rounded-full bg-[linear-gradient(90deg,#f28885,#e99355,#e9c85e,#98b958,#69c27e)]"></span> 98%
        </div>
        <div class="h-[277px] w-[706px] max-md:hidden">
          <div class="w-[882px] origin-top-left scale-[.8]"><Keyboard layout={app.layout} {heat} {mark} {slips} /></div>
        </div>
        <div class="hidden h-[125px] w-[326px] max-md:block">
          <div class="w-[609px] origin-top-left scale-[.535]"><Keyboard layout={app.layout} {heat} {mark} {slips} lettersOnly showPct={false} /></div>
        </div>
        {#if mostSlips}
          <span class="flex items-center gap-2.5 text-[15px] font-medium text-sub">
            <span class="grid h-6 min-w-6 place-items-center rounded-full bg-[#f28885] px-1.5 font-mono text-[13px] font-bold text-on-accent">{mostSlips}</span>
            {T.stats.slips(mark, mostSlips)}
          </span>
        {/if}
        <!-- under the board, where Learn says where the finger slips: the room is there, and the page fits a laptop -->
        {#if mode === "reinforce" && app.reinforce?.pairs.length}
          <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <span class="caption">{T.stats.slowPairs}</span>
            {#each app.reinforce.pairs.slice(0, 8) as p (p.pair)}
              <span class="flex items-baseline gap-1.5 whitespace-nowrap"
                ><b class="rounded-lg bg-raised px-2 py-0.5 font-mono text-base">{p.pair}</b><span class="font-mono text-sm text-sub">{Math.round(p.cost)} ms</span></span
              >
            {/each}
          </div>
        {/if}
      </div>
    {/if}

    <!-- 3. Am I getting better: each number with its last 20 rounds, today's in the accent. -->
    <div class="col-span-4 flex flex-col gap-4 max-md:col-span-full">
      {#each tiles as t (t.label)}
        <div class="card flex flex-1 flex-col gap-3.5 px-5 py-[18px]">
          <div class="flex items-baseline justify-between gap-2">
            <span class="caption" style:color={t.color}>{t.label}</span>
            <span class="rounded-[7px] px-2 py-0.5 font-mono text-sm font-semibold whitespace-nowrap {TONE[t.tone]}">{t.chip}</span>
          </div>
          <div class="flex items-end gap-4">
            <b class="font-mono text-[40px] leading-none font-semibold">{t.value}<span class="ml-1 text-base text-sub">{t.unit}</span></b>
            <div class="flex h-11 flex-1 items-end gap-[3px] border-b border-line pb-1" role="img" aria-label={T.stats.last20}>
              {#each t.marks as m, i (i)}<span style={m}></span>{/each}
            </div>
          </div>
        </div>
      {/each}
    </div>

  {/if}

  <span class="order-2 col-span-full flex justify-center gap-1.5 text-sm font-medium text-sub"><kbd class="kbd">esc</kbd>{T.stats.back}</span>
</section>
