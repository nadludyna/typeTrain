<script lang="ts">
  // Basics, a minute or so that leads straight into Learn's first letters:
  // 1 type without looking, thumbs on space; 2 anchor on the home row and
  // space; 3 finger zones: the home row and the easy reaches up (E R U I);
  // 4 reach and return, ending in real words made of Learn's first letters;
  // 5 the same keys from memory, the keyboard away; 6 the letters Learn starts
  // with. The hands lie on the keyboard and the finger for the next key
  // reaches to it. A step's task must be done before Enter goes on; ← and →
  // move freely. Nothing here goes into the stats.
  import { deep, fingerColor } from "../core/keys";
  import { app, keep } from "../core/state.svelte";
  import { T } from "../core/texts";
  import Keyboard from "../typing/Keyboard.svelte";
  import Hands from "../ui/Hands.svelte";
  import HandsOnKeys from "../ui/HandsOnKeys.svelte";

  const FINGERS = ["lp", "lr", "lm", "li", "ri", "rm", "rr", "rp"];
  const ANCHOR = ["a", "s", "d", "f", " ", "j", "k", "l", ";"];
  const ZONES = ["a", "s", "d", "e", "f", "r", "j", "u", "k", "i", "l", ";"]; // lane by lane, left to right
  const LINES = ["fjf jfj dkd kdk sls lsl", "ded kik frf juj ded kik", "sad lad fed led all fall sale deal"];
  const POOL = ["a", "s", "d", "f", "j", "k", "l", "e", "r", "u", "i"];
  const BLIND = 12;
  const STEPS = T.welcome.steps;

  let step = $state(0);
  let board = $state<HTMLElement>();

  // 2 and 3: a set of keys pressed in order
  let anchored = $state(0);
  let zoned = $state(0);
  const anchorNext = $derived(ANCHOR[anchored] ?? "");
  const zoneNext = $derived(ZONES[zoned] ?? "");

  // 4: three lines typed through
  let line = $state(0);
  let at = $state(0);
  let miss = $state(false);
  const drill = $derived(LINES[line] ?? "");
  const drillNext = $derived(line < LINES.length ? (drill[at] ?? "") : "");

  // 5: letters from memory; two misses on one letter show its finger for a moment
  const blind = Array.from({ length: BLIND }, (_, i) => POOL[(i * 7 + 3) % POOL.length] ?? "f");
  let shown = $state(0);
  let first = $state(0); // right at the first try
  let misses = $state(0);
  let hint = $state(-1);
  let hintTimer = 0;

  const done = $derived([true, !anchorNext, !zoneNext, !drillNext, shown >= BLIND, true][step] ?? true);
  const target = $derived(step === 1 ? anchorNext : step === 2 ? zoneNext : step === 3 ? drillNext : "");
  const fingerIndex = (ch: string) => FINGERS.indexOf(app.layout?.rows.flat().find((k) => k.char === ch)?.finger ?? "");
  const marker = (ch: string) => (ch === " " ? "#a3abb5" : fingerColor(ch));

  // 6: Learn's first letters, grouped as the hands hold them: left home keys, the reach up, right home keys
  const firstLetters = $derived((app.learn?.letters ?? []).slice(0, app.learn?.unlocked ?? 6).map((l) => l.char));
  const groups = $derived.by(() => {
    const rows = app.layout?.rows ?? [];
    const rowOf = (c: string) => rows.findIndex((r) => r.some((k) => k.char === c));
    const left = (c: string) => fingerIndex(c) < 4;
    return [
      firstLetters.filter((c) => rowOf(c) === 1 && left(c)).sort((a, b) => fingerIndex(a) - fingerIndex(b)),
      firstLetters.filter((c) => rowOf(c) !== 1),
      firstLetters.filter((c) => rowOf(c) === 1 && !left(c)).sort((a, b) => fingerIndex(a) - fingerIndex(b)),
    ].filter((g) => g.length);
  });

  function start() {
    app.welcomed = true;
    keep("welcomed", true);
    app.go("learn");
  }
  function go(to: number) {
    step = Math.max(0, Math.min(STEPS.length - 1, to));
  }
  function next() {
    if (!done) return;
    if (step === STEPS.length - 1) start();
    else go(step + 1);
  }

  function onKey(e: KeyboardEvent) {
    if (app.settingsOpen) return;
    const k = e.key.toLowerCase();
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      go(step + (e.key === "ArrowRight" ? 1 : -1));
      return;
    }
    if (e.key === "Enter") {
      // only a finished task goes on, so a stray Enter cannot skip a step
      e.preventDefault();
      next();
      return;
    }
    if (e.key.length !== 1) return;
    if (k === " ") e.preventDefault(); // space is a key of the task here, not a page scroll
    if (step === 1 && k === anchorNext) anchored++;
    else if (step === 2 && k === zoneNext) zoned++;
    else if (step === 3 && drillNext) {
      if (k === drillNext) {
        miss = false;
        if (at + 1 < drill.length) at++;
        else {
          line++;
          at = 0;
        }
      } else miss = true;
    } else if (step === 4 && shown < BLIND) {
      const want = blind[shown] ?? "";
      if (k === want) {
        if (misses === 0) first++;
        shown++;
        misses = 0;
        hint = -1;
      } else if (++misses >= 2) {
        hint = fingerIndex(want);
        clearTimeout(hintTimer);
        hintTimer = window.setTimeout(() => (hint = -1), 700);
      }
    }
  }
</script>

<svelte:window onkeydown={onKey} />

{#snippet keys(open: Set<string>, next: string)}
  {#if app.layout}
    <div bind:this={board} class="relative mb-24 max-md:hidden">
      <Keyboard layout={app.layout} {next} {open} />
      <HandsOnKeys {board} target={next} />
    </div>
  {/if}
{/snippet}

{#snippet heading(title: string, text: string)}
  <div class="flex flex-col items-center gap-2 text-center">
    <h1 class="text-[34px] leading-tight font-bold">{title}</h1>
    <p class="max-w-[640px] text-lg font-medium text-sub">{text}</p>
  </div>
{/snippet}

{#snippet progress(n: number, all: number)}
  <span class="flex h-7 items-center gap-3 font-mono text-[15px] text-sub">
    <span><b class="text-ink">{n}</b> / {all}</span>
    {#if n >= all}<span class="font-ui font-semibold text-good">✓ {T.welcome.done}</span>{/if}
  </span>
{/snippet}

<section class="flex w-full flex-col items-center gap-6">
  <!-- where I am in Basics -->
  <ol class="flex items-center gap-2.5 text-[15px] font-semibold max-md:hidden">
    {#each STEPS as s, i (s)}
      {#if i > 0}<span class="h-0.5 w-8 rounded-full {i <= step ? 'bg-good' : 'bg-track'}"></span>{/if}
      <li>
        <button
          type="button"
          class="flex items-center gap-2 whitespace-nowrap {i === step ? 'text-accent-text' : i < step ? 'text-ink' : 'text-muted'}"
          onclick={() => go(i)}
        >
          <span
            class="grid size-7 place-items-center rounded-full font-mono text-sm {i < step
              ? 'bg-good/20 text-good'
              : i === step
                ? 'bg-accent text-on-accent'
                : 'shadow-[inset_0_0_0_1.5px_var(--track)]'}">{i < step ? "✓" : i + 1}</span
          >{s}
        </button>
      </li>
    {/each}
  </ol>

  {#if step === 0}
    {@render heading(T.welcome.s1.title, T.welcome.s1.text)}
    <Hands thumbs />
    <p class="text-[15px] font-medium text-sub">{T.welcome.s1.hint}</p>
  {:else if step === 1}
    {@render heading(T.welcome.s2.title, T.welcome.s2.text)}
    {@render progress(anchored, ANCHOR.length)}
    {@render keys(new Set(ANCHOR.slice(0, anchored)), anchorNext)}
  {:else if step === 2}
    {@render heading(T.welcome.s3.title, T.welcome.s3.text)}
    {@render progress(zoned, ZONES.length)}
    <!-- the zones lit from the start, in their fingers' colours; the next one ringed -->
    {@render keys(new Set(ZONES), zoneNext)}
  {:else if step === 3}
    {@render heading(T.welcome.s4.title, T.welcome.s4.text)}
    <div class="flex flex-col items-center gap-1 font-mono">
      {#each LINES as d, li (d)}
        <p class="flex {li === line ? 'text-[28px]' : 'text-[20px]'}">
          {#each d as ch, ci (ci)}
            {@const now = li === line && ci === at}
            <span
              class="whitespace-pre rounded {li < line || (li === line && ci < at) ? 'text-ink' : now ? '' : 'text-muted'} {now && miss
                ? 'bg-bad-soft'
                : ''}"
              style:color={now ? (miss ? "var(--bad)" : marker(ch)) : undefined}
              style:box-shadow={now ? `inset 0 -3px 0 ${miss ? "var(--bad)" : marker(ch)}` : undefined}>{ch}</span
            >
          {/each}
        </p>
      {/each}
    </div>
    {@render progress(line, LINES.length)}
    {@render keys(new Set(), drillNext)}
  {:else if step === 4}
    {@render heading(T.welcome.s5.title, T.welcome.s5.text)}
    {#if shown < BLIND}
      <!-- a letter, not a button: no frame round it, a thin line under it -->
      <span class="border-b-2 border-line px-4 pb-1 font-mono text-8xl leading-none font-semibold uppercase">{blind[shown]}</span>
      <div class="h-24 transition-opacity duration-150 {hint >= 0 ? 'opacity-100' : 'opacity-0'}" aria-hidden={hint < 0}>
        <Hands now={hint} done={0} scale={0.5} />
      </div>
    {:else}
      <b class="font-mono text-6xl font-semibold" class:text-good={first >= BLIND - 2}>{first} / {BLIND}</b>
      <span class="text-lg font-medium text-sub">{T.welcome.s5.result(first, BLIND)}</span>
    {/if}
    {@render progress(shown, BLIND)}
    <span class="flex items-center gap-2 text-sm font-medium text-dim">{T.welcome.s5.anchor}</span>
  {:else}
    {@render heading(T.welcome.s6.title, T.welcome.s6.text(firstLetters.length))}
    <div class="flex items-center gap-4">
      {#each groups as g, gi (gi)}
        {#if gi > 0}<span class="text-2xl text-muted">·</span>{/if}
        <div class="flex gap-2">
          {#each g as c (c)}
            <span
              class="grid size-12 place-items-center rounded-[10px] text-xl font-semibold text-[#f5f5f7] uppercase [text-shadow:0_1px_1px_rgb(0_0_0/.35)]"
              style:background={deep(fingerColor(c))}
              style:box-shadow="0 3px 0 color-mix(in srgb, {fingerColor(c)} 35%, #000)">{c}</span
            >
          {/each}
        </div>
      {/each}
    </div>
  {/if}

  <!-- the way on: a button once the step's task is done, Enter does the same -->
  <div class="flex flex-col items-center gap-2">
    {#if done}
      <button type="button" class="primary" onclick={next}>{step === STEPS.length - 1 ? T.welcome.start : T.welcome.nextStep}</button>
      <span class="text-sm font-medium text-sub">press <b class="font-mono text-ink">enter</b></span>
    {:else}
      <span class="flex items-center gap-1.5 text-sm font-medium text-sub"><kbd class="kbd">←</kbd><kbd class="kbd">→</kbd>{T.welcome.step}</span>
    {/if}
  </div>
</section>
