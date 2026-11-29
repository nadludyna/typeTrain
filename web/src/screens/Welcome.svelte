<script lang="ts">
  // Basics, in four steps: type without looking; the home row, felt by its
  // bumps; a tour that walks the keyboard finger by finger, left pinky to
  // right pinky (press each lit key once; its presses are never sent); and
  // the letters Learn starts with. ← and → move between steps, Enter goes on.
  import type { Key } from "../core/api-types";
  import { deep, fingerColor } from "../core/keys";
  import { app, keep } from "../core/state.svelte";
  import { T } from "../core/texts";
  import Keyboard from "../typing/Keyboard.svelte";
  import Hands from "../ui/Hands.svelte";

  const FINGERS = ["lp", "lr", "lm", "li", "ri", "rm", "rr", "rp"];
  const BLOCK = 10; // the letter block: the first ten keys of the three letter rows
  const STEPS = T.welcome.steps;

  let step = $state(0);

  // the tour: for each finger its keys of the letter block, column by column, top to bottom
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
  const next = $derived(current?.keys[key] ?? "");
  // every key pressed so far on the tour keeps its finger's colour: the board fills up as you go
  const toured = $derived(
    new Set([...tour.slice(0, finger).flatMap((f) => f.keys), ...(current?.keys.slice(0, key) ?? [])]),
  );

  // the home row: both bumps felt
  let felt = $state<Record<string, boolean>>({ f: false, j: false });
  // each finger's home key: the left hand's first key of the row, the right hand's last
  const homeKeys = $derived.by(() => {
    const row = app.layout?.rows[1] ?? [];
    return FINGERS.map((f) => (f.startsWith("l") ? row.find((k) => k.finger === f) : row.findLast((k) => k.finger === f))).filter(
      (k): k is Key => k !== undefined,
    );
  });
  const first = $derived((app.learn?.letters ?? []).slice(0, app.learn?.unlocked ?? 6));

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
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      go(step + (e.key === "ArrowRight" ? 1 : -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (step === STEPS.length - 1) start();
      else go(step + 1);
    } else if (step === 1 && (e.key === "f" || e.key === "j")) {
      felt[e.key] = true;
    } else if (step === 2 && e.key.toLowerCase() === next) {
      if (key + 1 < (current?.keys.length ?? 0)) key++;
      else if (finger + 1 < tour.length) {
        finger++;
        key = 0;
      } else go(3);
    }
  }
</script>

<svelte:window onkeydown={onKey} />

<section class="flex w-full max-w-[1008px] flex-1 flex-col items-center gap-6">
  <!-- where I am in Basics -->
  <ol class="flex items-center gap-3 text-[15px] font-semibold max-md:hidden">
    {#each STEPS as s, i (s)}
      {#if i > 0}<span class="h-0.5 w-14 rounded-full {i <= step ? 'bg-good' : 'bg-track'}"></span>{/if}
      <li>
        <button type="button" class="flex items-center gap-2 {i === step ? 'text-accent-text' : i < step ? 'text-ink' : 'text-muted'}" onclick={() => go(i)}>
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
    <div class="flex flex-1 flex-col items-center justify-center gap-8 text-center">
      <div class="flex flex-col items-center gap-3">
        <h1 class="text-[40px] leading-tight font-bold">{T.welcome.s1.title}</h1>
        <p class="max-w-[520px] text-lg font-medium text-sub">{T.welcome.s1.text}</p>
      </div>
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
    </div>
  {:else if step === 1}
    <div class="flex flex-1 flex-col items-center justify-center gap-7 text-center">
      <div class="flex flex-col items-center gap-3">
        <h1 class="text-[40px] leading-tight font-bold">{T.welcome.s2.title}</h1>
        <p class="max-w-[520px] text-lg font-medium text-sub">{T.welcome.s2.text}</p>
      </div>
      <Hands scale={0.8} />
      <div class="flex gap-10">
        {#each [homeKeys.slice(0, 4), homeKeys.slice(4, 8)] as group, g (g)}
          <div class="flex gap-1.5">
            {#each group as k (k.char)}
              <span
                class="relative grid size-11 place-items-center rounded-[9px] text-lg font-semibold text-[#f5f5f7] uppercase [text-shadow:0_1px_1px_rgb(0_0_0/.35)]"
                style:background={deep(fingerColor(k.char))}
                style:box-shadow="0 3px 0 color-mix(in srgb, {fingerColor(k.char)} 35%, #000)"
                >{k.char}{#if k.home}<span class="absolute bottom-1.5 h-0.5 w-3 rounded-full bg-white/60"></span>{/if}</span
              >
            {/each}
          </div>
        {/each}
      </div>
      <span class="flex items-center gap-3 text-lg font-semibold">
        {T.welcome.s2.press}
        {#each ["f", "j"] as k (k)}
          <span
            class="flex h-10 items-center gap-2 rounded-[10px] px-3 font-mono uppercase {felt[k]
              ? 'bg-good/15 text-good'
              : 'text-accent-text shadow-[inset_0_0_0_1.5px_currentColor]'}">{k}{#if felt[k]}✓{/if}</span
          >
        {/each}
      </span>
    </div>
  {:else if step === 2}
    <div class="flex flex-col items-center gap-6">
      <div class="flex items-center gap-12">
        <Hands now={finger} done={finger} scale={0.75} />
        {#if current}
          <div class="flex flex-col gap-2">
            <span class="flex items-center gap-4 text-[34px] font-bold"
              >{T.welcome.s3.press}
              <span class="grid size-14 place-items-center rounded-xl text-on-accent uppercase" style:background={fingerColor(next)}>{next}</span></span
            >
            <span class="text-lg font-semibold" style:color={fingerColor(next)}>{T.fingers[current.finger]}</span>
            <span class="flex gap-1.5">
              {#each current.keys as k, i (k)}
                <span
                  class="grid size-9 place-items-center rounded-lg font-mono font-semibold uppercase {i < key
                    ? 'text-[#f5f5f7]'
                    : i === key
                      ? 'text-ink shadow-[inset_0_0_0_1.5px_currentColor]'
                      : 'text-muted shadow-[inset_0_0_0_1px_var(--line)]'}"
                  style:background={i < key ? deep(fingerColor(k)) : undefined}>{k}</span
                >
              {/each}
            </span>
          </div>
        {/if}
      </div>
      {#if app.layout}<div class="max-md:hidden"><Keyboard layout={app.layout} {next} open={toured} /></div>{/if}
      <span class="text-sm font-medium text-sub">{T.welcome.s3.note}</span>
    </div>
  {:else}
    <div class="flex flex-1 flex-col items-center justify-center gap-8 text-center">
      <div class="flex flex-col items-center gap-3">
        <h1 class="text-[40px] leading-tight font-bold">{T.welcome.s4.title}</h1>
        <p class="text-lg font-medium text-sub">{T.welcome.s4.text(first.length)}</p>
      </div>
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
    </div>
  {/if}

  <div class="flex gap-6 text-sm font-medium text-sub">
    <span class="flex items-center gap-1.5"><kbd class="kbd">←</kbd><kbd class="kbd">→</kbd>{T.welcome.step}</span>
    {#if step < STEPS.length - 1}<span class="flex items-center gap-1.5"><kbd class="kbd">enter</kbd>{T.welcome.next}</span>{/if}
  </div>
</section>
