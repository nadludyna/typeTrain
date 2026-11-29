<script lang="ts">
  // Basics: one lesson that flows, a minute long, ending in Learn's first
  // letters. The keyboard and the hands stay put; only the instruction and
  // the line to type change, and each stage stands on the one before:
  // find home (F and J), rest every finger, keep a rhythm on the home row,
  // reach up and come back, type the first real words. A finished line shows
  // a tick and the next one follows by itself. The keys typed so far keep
  // their finger's colour, so the board fills up as you go. Nothing here goes
  // into the stats.
  import { deep, fingerColor } from "../core/keys";
  import { app, keep } from "../core/state.svelte";
  import { T } from "../core/texts";
  import Keyboard from "../typing/Keyboard.svelte";
  import HandsOnKeys from "../ui/HandsOnKeys.svelte";

  const LINES = ["fj", "asdf jkl;", "fjf jfj dkd kdk sls lsl", "ded kik frf juj", "sad lad fed led all fall sale deal"];
  const PAUSE = 700; // ms the tick shows before the next line

  let stage = $state(0);
  let at = $state(0);
  let miss = $state(false);
  let ticked = $state(false);
  let board = $state<HTMLElement>();
  let typed = $state(new Set<string>());

  const line = $derived(LINES[stage] ?? "");
  const finished = $derived(stage >= LINES.length);
  const next = $derived(finished || ticked ? "" : (line[at] ?? ""));
  const firstLetters = $derived((app.learn?.letters ?? []).slice(0, app.learn?.unlocked ?? 6).map((l) => l.char));
  const marker = (ch: string) => (ch === " " ? "#a3abb5" : fingerColor(ch));

  function start() {
    app.welcomed = true;
    keep("welcomed", true);
    app.go("learn");
  }

  function onKey(e: KeyboardEvent) {
    if (app.settingsOpen) return;
    if (finished) {
      if (e.key === "Enter") {
        e.preventDefault();
        start();
      }
      return;
    }
    if (e.key.length !== 1 || ticked) return;
    e.preventDefault(); // space is a key of the lesson, not a page scroll
    const k = e.key.toLowerCase();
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
    // the line is done: a tick, then the next line by itself
    ticked = true;
    setTimeout(() => {
      ticked = false;
      at = 0;
      stage++;
    }, PAUSE);
  }
</script>

<svelte:window onkeydown={onKey} />

<section class="flex w-[900px] flex-col items-center gap-5 max-md:w-full">
  <!-- how far through the lesson: one bar, a segment a stage -->
  <div class="flex w-full items-center gap-4">
    <div class="flex flex-1 gap-1.5" role="img" aria-label="{Math.min(stage, LINES.length)} of {LINES.length}">
      {#each LINES as _, i (i)}
        <span class="h-1.5 flex-1 rounded-full {i < stage || (i === stage && ticked) ? 'bg-good' : i === stage ? 'bg-accent' : 'bg-track'}"
        ></span>
      {/each}
    </div>
    <button
      type="button"
      class="text-sm font-semibold whitespace-nowrap text-sub hover:text-ink {finished ? 'invisible' : ''}"
      onclick={start}>{T.welcome.skip} →</button
    >
  </div>

  <!-- what to do, and why: the same room on every stage -->
  <div class="flex h-[96px] flex-col items-center gap-2 text-center">
    <h1 class="text-[32px] leading-tight font-bold">{finished ? T.welcome.doneTitle : T.welcome.title[stage]}</h1>
    <p class="max-w-[680px] text-lg leading-snug font-medium text-sub">
      {finished ? T.welcome.doneText(firstLetters.length) : T.welcome.text[stage]}
    </p>
  </div>

  <!-- the line to type, or at the end the way into Learn -->
  <div class="flex h-[84px] items-center justify-center">
    {#if finished}
      <div class="flex items-center gap-6">
        <div class="flex gap-2">
          {#each firstLetters as c (c)}
            <span
              class="grid size-12 place-items-center rounded-[10px] text-xl font-semibold text-[#f5f5f7] uppercase [text-shadow:0_1px_1px_rgb(0_0_0/.35)]"
              style:background={deep(fingerColor(c))}
              style:box-shadow="0 3px 0 color-mix(in srgb, {fingerColor(c)} 35%, #000)">{c}</span
            >
          {/each}
        </div>
        <div class="flex flex-col items-center gap-1.5">
          <button type="button" class="primary" onclick={start}>{T.welcome.start}</button>
          <span class="text-sm font-medium text-sub">press <b class="font-mono text-ink">enter</b></span>
        </div>
      </div>
    {:else}
      <p class="flex items-center font-mono text-[34px]" aria-label={line}>
        {#each line as ch, i (i)}
          {@const now = i === at && !ticked}
          <span
            class="rounded px-[1px] whitespace-pre {i < at || ticked ? 'text-ink' : now ? '' : 'text-muted'} {now && miss ? 'bg-bad-soft' : ''}"
            style:color={now ? (miss ? "var(--bad)" : marker(ch)) : undefined}
            style:box-shadow={now ? `inset 0 -3px 0 ${miss ? "var(--bad)" : marker(ch)}` : undefined}
            >{ch === " " && now ? "␣" : ch}</span
          >
        {/each}
        <span class="ml-4 font-ui text-2xl text-good transition-opacity duration-200 {ticked ? 'opacity-100' : 'opacity-0'}">✓</span>
      </p>
    {/if}
  </div>

  <!-- the keyboard and the hands, the same through the whole lesson -->
  {#if app.layout}
    <div bind:this={board} class="relative mb-24 max-md:hidden">
      <Keyboard layout={app.layout} {next} open={typed} />
      <HandsOnKeys {board} target={next} />
    </div>
  {/if}
</section>
