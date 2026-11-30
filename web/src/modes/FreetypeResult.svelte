<script lang="ts">
  // A Freetype round's result: on top the same line as Learn's and
  // Reinforce's (steadiness on its scale, the notch where the word list grows,
  // speed and accuracy, what the round changed); under it every word shaded by
  // its speed (red only for a mistake), its speed, accuracy and time shown
  // over it when pointed at, and why the round's words came. Tab or Enter
  // goes on.
  import { keys } from "../core/route.svelte";
  import { T } from "../core/texts.svelte";
  import type { RoundResult, WordSpeed } from "./result";
  import ResultStrip from "./ResultStrip.svelte";

  let { result, done }: { result: RoundResult; done: () => void } = $props();

  // the word pointed at, placed over it inside the words' card (offsets, so the frame's zoom needs no care)
  let tip = $state<{ w: WordSpeed; x: number; y: number } | null>(null);
  let list = $state<HTMLElement>();
  function point(e: MouseEvent, w: WordSpeed) {
    const el = e.currentTarget;
    if (!(el instanceof HTMLElement) || !list) return;
    tip = { w, x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop - list.scrollTop };
  }

  // the words from slow to fast, by the round's own spread
  const speeds = $derived(result.words.map((w) => w.wpm).filter((v): v is number => v !== null));
  const lo = $derived(Math.min(...speeds));
  const hi = $derived(Math.max(...speeds));
  function wordStyle(w: WordSpeed) {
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
  <div class="h-[100px] flex-none"><ResultStrip {result} hint="" region={false} /></div>

  <div class="card relative flex min-h-0 flex-col gap-3 px-5 py-4">
    <div class="flex items-center justify-between">
      <span class="caption text-ink">{T.result.words}</span>
      <span class="flex items-center gap-2 text-[15px] font-medium text-sub"
        >{T.result.slow}<span class="h-2.5 w-24 rounded-full bg-[linear-gradient(90deg,#e99355,#e9c85e,var(--raised))]"></span>{T.result.fast}</span
      >
    </div>
    <p bind:this={list} class="flex min-h-0 flex-wrap gap-x-1.5 gap-y-1.5 overflow-y-auto" onscroll={() => (tip = null)}>
      {#each result.words as w, i (i)}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <span
          class="cursor-default rounded-md px-1.5 py-0.5 font-mono text-base hover:outline-1 hover:outline-sub"
          style={wordStyle(w)}
          onmouseenter={(e) => point(e, w)}
          onmouseleave={() => (tip = null)}>{w.word}</span
        >
      {/each}
    </p>
    {#if tip}
      <span
        class="pointer-events-none absolute z-10 flex -translate-x-1/2 -translate-y-full gap-4 rounded-lg bg-raised px-3 py-2 font-mono text-sm whitespace-nowrap shadow-[0_8px_24px_rgb(0_0_0/.45)]"
        style:left="{tip.x}px"
        style:top="{tip.y - 6}px"
        role="tooltip"
      >
        <span><b class="text-ink">{tip.w.wpm ?? "–"}</b> <span class="text-sub">{T.live.wpm}</span></span>
        <span><b class={tip.w.acc < 100 ? "text-bad" : "text-good"}>{tip.w.acc}%</b> <span class="text-sub">{T.result.accuracy}</span></span>
        <span><b class="text-ink">{(tip.w.ms / 1000).toFixed(2)} s</b> <span class="text-sub">{T.result.time}</span></span>
      </span>
    {/if}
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
