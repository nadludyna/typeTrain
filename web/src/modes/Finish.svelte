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

<!-- in the places of the typing screen: the title and the way on where the text stands, the keyboard where it stands -->
<section class="flex w-full flex-1 flex-col gap-7">
  <div class="flex h-[140px] flex-none flex-col justify-between">
    <div class="flex items-baseline gap-4">
      <h2 class="text-[28px] leading-tight font-bold">{T.finish.title}</h2>
      <p class="font-mono text-sm text-sub">{T.finish.took(letters.length, days, app.learn?.history.count ?? 0)}</p>
    </div>
    <div class="card grid w-full grid-cols-[auto_1fr_1fr_auto] items-center gap-8 px-5 py-2.5 max-md:grid-cols-2">
      <div class="flex flex-col">
        <span class="caption text-xs text-accent-text">{T.finish.next}</span>
        <b class="text-xl font-bold">{T.nav.reinforce}</b>
      </div>
      <div class="flex flex-col items-center text-center">
        <b class="font-mono text-[22px] font-semibold">{words}</b>
        <span class="text-sm font-medium text-sub">{T.finish.words}</span>
      </div>
      <div class="flex flex-col items-center text-center">
        <b class="font-mono text-[22px] font-semibold text-accent-text">{speed}<span class="ml-1 text-sm text-sub">{T.live.wpm}</span></b>
        <span class="text-sm font-medium text-sub">{T.finish.speed}</span>
      </div>
      <button type="button" class="primary" onclick={() => app.go("reinforce")}>{T.finish.start}</button>
    </div>
  </div>

  <span class="flex items-center gap-6 text-sm font-medium text-sub">
    <span class="flex items-center gap-1.5"><kbd class="kbd">enter</kbd>{T.finish.start}</span>
    <span class="flex items-center gap-1.5"><kbd class="kbd">esc</kbd>{T.finish.stay}</span>
  </span>

  {#if app.layout}
    <div bind:this={board} class="relative mt-auto max-md:hidden">
      <Keyboard layout={app.layout} open={all} hands />
      {#if app.hands}<HandsOnKeys {board} />{/if}
    </div>
  {/if}
</section>
