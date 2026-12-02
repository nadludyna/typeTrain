<script lang="ts">
  // Basics: one lesson in steps, ending in Learn's first letters. The
  // keyboard and the hand stay put; only the instruction and the line to type
  // change, and each step stands on the one before: find home (F and J), rest
  // every finger, keep a rhythm on the home row, reach up and come back, type
  // the first words. A step is five lines: each finished line shows a tick
  // and fills a dot, and after the fifth the next step opens by itself. The
  // arrow keys (or the buttons under the line) go a step back or on, and the
  // numbered bar opens any step again, so you can stay on one as long as you
  // like. The keys typed so far keep their finger's colour, so the board
  // fills up as you go. Nothing here goes into the stats.
  import { FIRST, line as freshLine, STEPS } from "../core/basics";
  import { deep, fingerColor, otherLayout } from "../core/keys";
  import { app, keep } from "../core/state.svelte";
  import { keys } from "../core/route.svelte";
  import { T } from "../core/texts.svelte";
  import Board from "../typing/Board.svelte";
  import { toast } from "../ui/messages.svelte";

  const PAUSE = 300; // ms the tick shows before the next line: seen, and not waited for
  const REPS = 5; // lines a step, then the next step opens

  let stage = $state(0);
  let line = $state(FIRST[0] ?? "");
  let at = $state(0);
  let miss = $state(false);
  let ticked = $state(false);
  let reps = $state(0); // lines typed through in this visit of the step
  let typed = $state(new Set<string>()); // the keys typed in this visit of the step: the keyboard lights them
  let done = $state(new Set<number>()); // the steps whose five lines were typed through in one visit
  const opened = new Set<number>([0]); // the steps whose first line was shown
  let pending: ReturnType<typeof setTimeout> | undefined;

  const finished = $derived(stage >= STEPS);
  // the hand stays on the line's last key through the tick, so it does not blink out between lines;
  // only the key to press next goes dark, as there is none
  const rest = $derived(finished ? "" : (line[at] ?? ""));
  const next = $derived(ticked ? "" : rest);
  const firstLetters = $derived((app.learn?.letters ?? []).slice(0, app.learn?.unlocked ?? 6).map((l) => l.char));
  const marker = (ch: string) => (ch === " " ? "#a3abb5" : fingerColor(ch));

  /** go opens a step (STEPS is the end): its first line the first time, a fresh one after. */
  function go(step: number) {
    clearTimeout(pending);
    ticked = false;
    miss = false;
    at = 0;
    reps = 0;
    typed = new Set();
    stage = step;
    if (step >= STEPS) return;
    line = opened.has(step) ? freshLine(step) : (FIRST[step] ?? "");
    opened.add(step);
  }

  function start() {
    app.welcomed = true;
    keep("welcomed", true);
    app.go("learn");
  }

  keys(onKey);
  function onKey(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return; // a shortcut, never a key of the lesson
    if (e.key === "Enter" || e.key === "ArrowRight") {
      e.preventDefault();
      if (!finished) go(stage + 1);
      else if (e.key === "Enter") start();
      return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (stage > 0) go(stage - 1);
      return;
    }
    if (finished || e.key.length !== 1) return;
    e.preventDefault(); // space is a key of the lesson, not a page scroll
    if (otherLayout(e.key)) {
      toast(T.warn.layout);
      return;
    }
    const k = e.key.toLowerCase();
    if (ticked) {
      // a key during the tick goes on at once: the next line comes, and the key counts on it if it is its first
      onward();
      if (finished || k !== next) return;
    }
    if (k !== next) {
      miss = true;
      return;
    }
    miss = false;
    if (k !== " ") typed = new Set([...typed, k]);
    if (at + 1 < line.length) {
      at++;
      return;
    }
    // the line is done: a tick, then a fresh line of the same step, or after the fifth the next step
    ticked = true;
    reps++;
    if (reps >= REPS) done = new Set([...done, stage]);
    pending = setTimeout(onward, PAUSE);
  }

  /** onward leaves the tick: a fresh line of the same step, or after the fifth the next step. */
  function onward() {
    clearTimeout(pending);
    if (reps >= REPS) return go(stage + 1);
    ticked = false;
    at = 0;
    line = freshLine(stage);
  }
</script>


<!-- the same places as a mode's screen: the steps on top, then the step and its line, the line of the round, the keyboard -->
<div class="flex h-[60px] w-full flex-none flex-col justify-center gap-1.5 max-md:h-auto">
  <!-- it reads as a lesson of steps, and which one this is; here, in the steps' own slot, so the screen below stays where a mode's is -->
  <span class="caption text-accent-text {finished ? 'invisible' : ''}">{T.welcome.step(Math.min(stage + 1, FIRST.length), FIRST.length)}</span>
  <!-- how far through the lesson: a tab a step with its number and name (only the number on a phone), a done one ticked; each opens its step again -->
  <div class="flex items-center gap-4">
    <div class="flex flex-1 gap-1.5">
      {#each FIRST as _, i (i)}
        <button
          type="button"
          aria-current={i === stage ? "step" : undefined}
          title={T.welcome.title[i]}
          class="flex h-8 min-w-0 flex-[1_1_auto] items-center gap-2 rounded-md px-2.5 text-xs font-semibold transition-colors max-md:justify-center {i === stage
            ? 'bg-accent text-on-accent'
            : done.has(i)
              ? 'bg-good/25 text-good-text hover:bg-good/35'
              : 'bg-track text-dim hover:bg-raised hover:text-ink'}"
          onclick={() => go(i)}
          ><span class="font-mono">{done.has(i) && i !== stage ? "✓" : i + 1}</span>
          <!-- the name is the button's name on a phone too, only not shown there -->
          <span class="truncate max-md:sr-only">{T.welcome.title[i]}</span></button
        >
      {/each}
    </div>
    <button
      type="button"
      class="text-sm font-semibold whitespace-nowrap text-sub hover:text-ink {finished ? 'invisible' : ''}"
      onclick={start}>{T.welcome.skip} →</button
    >
  </div>
</div>

<section class="flex w-full flex-none flex-col gap-2.5" aria-label="Line to type">
  <!-- the step: what it is and what to do, right over the line it asks for -->
  {#key stage}<div class="enter mb-1 flex flex-col gap-1.5">
    <h1 class="text-2xl leading-tight font-bold">{finished ? T.welcome.doneTitle : T.welcome.title[stage]}</h1>
    <p class="text-base leading-snug font-medium text-sub">
      {finished ? T.welcome.doneText(firstLetters.length) : T.welcome.text[stage]}
    </p>
  </div>{/key}
  <div class="flex h-[1.8em] items-start font-mono text-[30px] leading-[1.55]">
    {#if finished}
      <!-- the way into Learn, or round again -->
      <div class="flex items-center gap-6 font-ui">
        <div class="flex gap-2">
          {#each firstLetters as c (c)}
            <span
              class="grid size-11 place-items-center rounded-[10px] text-xl font-semibold text-[#f5f5f7] uppercase [text-shadow:0_1px_1px_rgb(0_0_0/.35)]"
              style:background={deep(fingerColor(c))}
              style:box-shadow="0 3px 0 color-mix(in srgb, {fingerColor(c)} 35%, #000)">{c}</span
            >
          {/each}
        </div>
        <button type="button" class="primary" onclick={start}>{T.welcome.start}</button>
        <button type="button" class="text-sm font-semibold text-sub hover:text-ink" onclick={() => go(0)}>{T.welcome.again}</button>
      </div>
    {:else}
      {#key line}<p class="tick flex items-center" aria-label={line}>
        {#each line as ch, i (i)}
          {@const now = i === at && !ticked}
          <span
            class="rounded whitespace-pre {i < at || ticked ? 'text-ink' : now ? '' : 'text-muted'} {now && miss ? 'bg-bad-soft' : ''}"
            style:color={now ? (miss ? "var(--bad)" : marker(ch)) : undefined}
            style:box-shadow={now ? `inset 0 -3px 0 ${miss ? "var(--bad)" : marker(ch)}` : undefined}
            >{ch === " " && now ? "␣" : ch}</span
          >
        {/each}
        <span class="ml-4 font-ui text-2xl text-good transition-opacity duration-160 {ticked ? 'opacity-100' : 'opacity-0'}">✓</span>
      </p>{/key}
      <!-- how many times this line is typed: in its row, so it reads as "this line ×5", not as a second row of steps;
           at the row's end, so it stays put whatever the line's length; a phone does not type, and its line leaves no room -->
      <span class="ml-auto flex h-[1.55em] flex-none items-center gap-1.5 pl-4 max-md:hidden" role="img" aria-label="{reps} / {REPS}">
        {#each { length: REPS } as _, i (i)}
          <span class="size-2.5 rounded-full transition-[background-color,scale] duration-160 {i < reps ? 'scale-110 bg-good' : 'bg-track'}"></span>
        {/each}
      </span>
    {/if}
  </div>
  <div class="h-[3px] rounded-full bg-track">
    <div
      class="h-[3px] origin-left rounded-full bg-accent transition-[scale] duration-200"
      style:scale="{finished ? 1 : ticked ? 1 : at / Math.max(1, line.length)} 1"
    ></div>
  </div>
  <div class="flex h-7 items-center justify-between text-[13px] text-dim">
    {#if finished}
      <span></span>
      <span class="flex items-center gap-1.5"><kbd class="kbd">enter</kbd>{T.welcome.start}</span>
    {:else}
      <button
        type="button"
        class="ghost {stage > 0 ? '' : 'invisible'}"
        onclick={() => go(stage - 1)}><kbd class="kbd">←</kbd>{T.welcome.back}</button
      >
      <button
        type="button"
        class="ghost"
        onclick={() => go(stage + 1)}>{stage + 1 < STEPS ? T.welcome.next : T.welcome.finish}<kbd class="kbd">→</kbd></button
      >
    {/if}
  </div>
</section>

<!-- the keyboard and the hand, the same through the whole lesson -->
<Board {next} target={rest} open={typed} lesson />
