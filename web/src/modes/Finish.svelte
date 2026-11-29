<script lang="ts">
  // Learn's last letter is open: the whole board lit, how long it took, and
  // Reinforce as the next step with the numbers it starts from. Enter goes on;
  // Esc stays in Learn.
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts";
  import Keyboard from "../typing/Keyboard.svelte";
  import HandsOnKeys from "../ui/HandsOnKeys.svelte";

  let { done }: { done: () => void } = $props();
  let board = $state<HTMLElement>();

  const letters = $derived(app.learn?.letters ?? []);
  const all = $derived(new Set(letters.map((l) => l.char)));
  const rounds = $derived(app.learn?.history.rounds ?? []);
  const days = $derived.by(() => {
    const first = rounds.reduce((min, r) => Math.min(min, Date.parse(r.finishedAt)), Date.now());
    return Math.max(1, Math.ceil((Date.now() - first) / 86_400_000));
  });
  const speed = $derived.by(() => {
    const last = rounds.slice(-10);
    return last.length ? Math.round(last.reduce((s, r) => s + r.wpm, 0) / last.length) : 0;
  });
  const words = $derived(app.reinforce?.wordLevels[0] ?? 200);
</script>

<svelte:window
  onkeydowncapture={(e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      app.go("reinforce");
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopImmediatePropagation();
      done();
    }
  }}
/>

<section class="flex w-full max-w-[1008px] flex-col items-center gap-6">
  <div class="flex flex-col items-center gap-2 text-center">
    <h2 class="text-[40px] leading-tight font-bold">{T.finish.title}</h2>
    <p class="font-mono text-[15px] text-sub">{T.finish.took(letters.length, days, app.learn?.history.count ?? 0)}</p>
  </div>

  {#if app.layout}
    <div bind:this={board} class="relative max-md:hidden">
      <Keyboard layout={app.layout} open={all} />
      {#if app.hands}<HandsOnKeys {board} />{/if}
    </div>
  {/if}

  <div class="card grid w-full grid-cols-[auto_1fr_1fr_auto] items-center gap-8 px-6 py-5 max-md:grid-cols-2">
    <div class="flex flex-col gap-1">
      <span class="caption text-accent-text">{T.finish.next}</span>
      <b class="text-2xl font-bold">{T.nav.reinforce}</b>
    </div>
    <div class="flex flex-col items-center gap-1 text-center">
      <b class="font-mono text-[26px] font-semibold">{words}</b>
      <span class="text-sm font-medium text-sub">{T.finish.words}</span>
    </div>
    <div class="flex flex-col items-center gap-1 text-center">
      <b class="font-mono text-[26px] font-semibold text-accent-text">{speed}<span class="ml-1 text-sm text-sub">{T.live.wpm}</span></b>
      <span class="text-sm font-medium text-sub">{T.finish.speed}</span>
    </div>
    <div class="flex flex-col items-center gap-2">
      <button type="button" class="primary" onclick={() => app.go("reinforce")}>{T.finish.start}</button>
      <span class="text-sm font-medium text-sub">press <b class="font-mono text-ink">enter</b></span>
    </div>
  </div>

  <span class="flex items-center gap-1.5 text-sm font-medium text-sub"><kbd class="kbd">esc</kbd>{T.finish.stay}</span>
</section>
