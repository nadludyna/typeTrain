<script lang="ts">
  // Learn's progress under the text, with the live numbers: the letter this
  // round leans on in a ring of its accuracy filling toward the mark it must
  // reach, and the letter that opens then, read as a sentence: O 87% of 90% to
  // unlock C. Usually it is the newest letter, which must reach the mark (chosen
  // in Settings); when an older letter slipped under the slip line, it holds the
  // next one back and is the one shown.
  import { fingerColor } from "../core/keys";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import { learnFocus } from "./learn";

  const stats = $derived(app.learn);
  const newest = $derived(stats ? stats.letters[stats.unlocked - 1] : undefined);
  const next = $derived(stats ? stats.letters[stats.unlocked] : undefined);
  const focused = $derived.by(() => {
    const c = learnFocus();
    return stats?.letters.find((l) => l.char === c) ?? newest;
  });
  // an older letter in focus slipped: it holds the next one back until it is over the slip line again
  const holding = $derived(focused !== newest);
  const line = $derived(stats ? (holding ? stats.slip : stats.mastery) : 0);
  // While you type, the bar moves with this round: its own accuracy on the letter weighs in more the
  // more you press it. The saved level replaces it when the round is in. Whole percents: the bar is
  // drawn again only when the number on it changes.
  const level = $derived.by(() => {
    if (!focused) return 0;
    const [right = 0, all = 0] = app.liveLetters[focused.char] ?? [];
    if (!all) return Math.round(focused.level);
    const w = all / (all + 20);
    return Math.round(focused.level * (1 - w) + (right / all) * 100 * w);
  });
  const reached = $derived(level >= line);
  const R = 17;
  const C = 2 * Math.PI * R;
  // a point on the ring at the mark, r from the centre (the svg is turned a quarter back, so 0 % is at the top)
  const tick = (r: number) => ({ x: 20 + r * Math.cos((line / 100) * 2 * Math.PI), y: 20 + r * Math.sin((line / 100) * 2 * Math.PI) });
</script>

{#if stats && focused}
  <span class="flex items-center gap-3" title={next ? T.stats.bring(focused.char, line, next.char) : undefined}>
    <!-- the letter in a ring of its accuracy, in its finger's colour, green once it is over the mark (the tick) -->
    <span class="relative grid size-10 flex-none place-items-center" role="img" aria-label={T.letter.accuracy(level)}>
      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" class="absolute inset-0 -rotate-90">
        <circle cx="20" cy="20" r={R} fill="none" stroke="var(--track)" stroke-width="3" />
        <circle
          cx="20"
          cy="20"
          r={R}
          fill="none"
          stroke={reached ? "var(--color-good)" : fingerColor(focused.char)}
          stroke-width="3"
          stroke-linecap="round"
          stroke-dasharray="{(Math.min(100, level) / 100) * C} {C}"
        />
        <line x1={tick(R - 4).x} y1={tick(R - 4).y} x2={tick(R + 4).x} y2={tick(R + 4).y} stroke="var(--ink)" stroke-width="2" stroke-linecap="round" />
      </svg>
      <span class="font-mono text-base font-semibold text-ink uppercase" aria-hidden="true">{focused.char}</span>
    </span>
    <b class="text-lg font-semibold text-ink tabular-nums">{level}%</b>
    {#if next}
      <span class="text-sub">{T.letter.toUnlock(line)}</span>
      <span
        class="grid size-8 place-items-center rounded-lg font-mono text-base font-semibold text-accent-text uppercase shadow-[inset_0_0_0_1.5px_currentColor]"
        title={T.letter.next}>{next.char}</span
      >
    {/if}
  </span>
{/if}
