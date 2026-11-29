<script lang="ts">
  // Basics, in six steps, each with something for the hands to do, a few
  // minutes in all; nothing here goes into the stats.
  // 1 type without looking; 2 the home row: rest on it, press each home key;
  // 3 a tour of the keyboard finger by finger, left pinky to right pinky;
  // 4 back home: short reaches that return to the home row; 5 without looking:
  // home-row letters with the keyboard hidden; 6 the letters Learn starts with.
  // The hands lie on the keyboard and the finger for the next key reaches to it.
  // ← and → move between steps, Enter goes on.
  import type { Key } from "../core/api-types";
  import { deep, fingerColor } from "../core/keys";
  import { app, keep } from "../core/state.svelte";
  import { T } from "../core/texts";
  import Keyboard from "../typing/Keyboard.svelte";
  import Hands from "../ui/Hands.svelte";
  import HandsOnKeys from "../ui/HandsOnKeys.svelte";

  const FINGERS = ["lp", "lr", "lm", "li", "ri", "rm", "rr", "rp"];
  const BLOCK = 10; // the letter block: the first ten keys of the three letter rows
  const HOME = ["a", "s", "d", "f", "j", "k", "l", ";"];
  const DRILLS = ["ded kik frf juj", "sws lol aqa ;p;", "dcd k,k fvf jmj"];
  const BLIND = 10;
  const STEPS = T.welcome.steps;

  let step = $state(0);
  let board = $state<HTMLElement>();

  // 2: the home row, each key pressed once
  let homeDone = $state<string[]>([]);
  const homeNext = $derived(HOME.find((c) => !homeDone.includes(c)) ?? "");

  // 3: the tour, for each finger its keys of the letter block, column by column, top to bottom
  const tour = $derived.by(() => {
    const layout = app.layout;
    if (!layout) return [];
    return FINGERS.map((f) => {
      const keys: { k: Key; col: number; row: number }[] = [];
      layout.rows.slice(0, 3).forEach((row, r) => {
        row.slice(0, BLOCK).forEach((k, c) => {
          if (k.finger === f) keys.push({ k, col: c, row: r });
        });
      });
      keys.sort((a, b) => a.col - b.col || a.row - b.row);
      return { finger: f, keys: keys.map((x) => x.k.char) };
    });
  });
  let finger = $state(0);
  let key = $state(0);
  const current = $derived(tour[finger]);
  const tourNext = $derived(finger < tour.length ? (current?.keys[key] ?? "") : "");
  // every key pressed so far keeps its finger's colour: the board fills up as you go
  const toured = $derived(
    new Set([...tour.slice(0, finger).flatMap((f) => f.keys), ...(current?.keys.slice(0, key) ?? [])]),
  );

  // 4: back home, three short lines typed through
  let line = $state(0);
  let at = $state(0);
  let miss = $state(-1); // the position of the last wrong press, for a moment
  const drill = $derived(DRILLS[line] ?? "");
  const drillNext = $derived(line < DRILLS.length ? (drill[at] ?? "") : "");

  // 5: without looking, home-row letters one by one with the keyboard away
  const blind = Array.from({ length: BLIND }, (_, i) => HOME[(i * 5 + 3) % HOME.length] ?? "f");
  let shown = $state(0);
  let right = $state(0);

  const first = $derived((app.learn?.letters ?? []).slice(0, app.learn?.unlocked ?? 6));
  const target = $derived(step === 1 ? homeNext : step === 2 ? tourNext : step === 3 ? drillNext : "");

  function start() {
    app.welcomed = true;
    keep("welcomed", true);
    app.go("learn");
  }
  function go(to: number) {
    step = Math.max(0, Math.min(STEPS.length - 1, to));
  }

  function onKey(e: KeyboardEvent) {
    if (app.settingsOpen) return;
    const k = e.key.toLowerCase();
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      go(step + (e.key === "ArrowRight" ? 1 : -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (step === STEPS.length - 1) start();
      else go(step + 1);
    } else if (e.key.length !== 1) {
      return;
    } else if (step === 1 && k === homeNext) {
      homeDone = [...homeDone, k];
    } else if (step === 2 && k === tourNext) {
      if (key + 1 < (current?.keys.length ?? 0)) key++;
      else {
        finger++;
        key = 0;
      }
    } else if (step === 3 && drillNext) {
      e.preventDefault(); // the space here is a letter of the drill, not a page scroll
      if (k === drillNext) {
        miss = -1;
        if (at + 1 < drill.length) at++;
        else {
          line++;
          at = 0;
        }
      } else miss = at;
    } else if (step === 4 && shown < BLIND) {
      if (k === blind[shown]) right++;
      shown++;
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
    <p class="max-w-[620px] text-lg font-medium text-sub">{text}</p>
  </div>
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
    <span class="flex items-center gap-4 font-semibold">
      <span class="flex items-center gap-2"
        ><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"
          ><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg
        >{T.welcome.s1.text2}</span
      >
      <span class="text-muted">·</span>
      <span class="flex items-center gap-2 text-muted"
        ><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"
          ><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><path d="M3 3l18 18" /></svg
        >{T.welcome.s1.keys}</span
      >
    </span>
    <Hands />
    <p class="text-[15px] font-medium text-sub">{T.welcome.s1.posture}</p>
  {:else if step === 1}
    {@render heading(T.welcome.s2.title, T.welcome.s2.text)}
    <span class="flex items-center gap-3 font-mono text-[15px] text-sub">
      {#if homeNext}{T.welcome.s2.press} <b class="text-lg text-ink uppercase">{homeNext}</b> ·{/if}
      <b class="text-ink">{homeDone.length}</b> / {HOME.length}
      {#if !homeNext}<span class="font-ui font-semibold text-good">✓ {T.welcome.done}</span>{/if}
    </span>
    {@render keys(new Set(homeDone), homeNext)}
  {:else if step === 2}
    {@render heading(T.welcome.s3.title, T.welcome.s3.text)}
    <span class="flex items-center gap-3 text-[15px] text-sub">
      {#if tourNext && current}
        <span class="font-semibold" style:color={fingerColor(tourNext)}>{T.fingers[current.finger]}</span> ·
        <span class="font-mono"><b class="text-ink">{toured.size}</b> / {tour.flatMap((f) => f.keys).length}</span>
      {:else}<span class="font-semibold text-good">✓ {T.welcome.done}</span>{/if}
    </span>
    {@render keys(toured, tourNext)}
  {:else if step === 3}
    {@render heading(T.welcome.s4.title, T.welcome.s4.text)}
    <div class="flex flex-col items-center gap-1 font-mono text-[28px]">
      {#each DRILLS as d, li (d)}
        <p class="flex {li === line ? '' : 'text-[22px]'}">
          {#each d as ch, ci (ci)}
            <span
              class="whitespace-pre {li < line || (li === line && ci < at)
                ? 'text-ink'
                : li === line && ci === at
                  ? miss === ci
                    ? 'rounded bg-bad-soft text-bad'
                    : 'rounded text-accent-text underline decoration-2 underline-offset-8'
                  : 'text-muted'}">{ch}</span
            >
          {/each}
        </p>
      {/each}
    </div>
    {#if !drillNext}<span class="font-semibold text-good">✓ {T.welcome.done}</span>{/if}
    {@render keys(new Set(), drillNext)}
  {:else if step === 4}
    {@render heading(T.welcome.s5.title, T.welcome.s5.text)}
    {#if shown < BLIND}
      <span class="grid size-32 place-items-center rounded-3xl bg-surface font-mono text-7xl font-semibold uppercase shadow-[inset_0_0_0_1px_var(--line)]"
        >{blind[shown]}</span
      >
      <span class="font-mono text-[15px] text-sub"><b class="text-ink">{shown}</b> / {BLIND}</span>
    {:else}
      <b class="font-mono text-6xl font-semibold" class:text-good={right >= 8}>{right} / {BLIND}</b>
      <span class="text-lg font-medium text-sub">{T.welcome.s5.result(right, BLIND)}</span>
    {/if}
    <span class="flex items-center gap-2 text-sm font-medium text-dim">
      <span class="h-1 w-3 rounded-full bg-dim"></span>F · J<span class="h-1 w-3 rounded-full bg-dim"></span>
      {T.welcome.s5.bumps}
    </span>
  {:else}
    {@render heading(T.welcome.s6.title, T.welcome.s6.text(first.length))}
    <Hands scale={0.8} />
    <div class="flex gap-2">
      {#each first as l (l.char)}
        <span
          class="grid size-12 place-items-center rounded-[10px] text-xl font-semibold text-[#f5f5f7] uppercase [text-shadow:0_1px_1px_rgb(0_0_0/.35)]"
          style:background={deep(fingerColor(l.char))}
          style:box-shadow="0 3px 0 color-mix(in srgb, {fingerColor(l.char)} 35%, #000)">{l.char}</span
        >
      {/each}
    </div>
    <div class="flex flex-col items-center gap-2">
      <button type="button" class="primary" onclick={start}>{T.welcome.start}</button>
      <span class="text-sm font-medium text-sub">press <b class="font-mono text-ink">enter</b></span>
    </div>
  {/if}

  <div class="flex gap-6 text-sm font-medium text-sub">
    <span class="flex items-center gap-1.5"><kbd class="kbd">←</kbd><kbd class="kbd">→</kbd>{T.welcome.step}</span>
    {#if step < STEPS.length - 1}<span class="flex items-center gap-1.5"><kbd class="kbd">enter</kbd>{T.welcome.next}</span>{/if}
  </div>
</section>
