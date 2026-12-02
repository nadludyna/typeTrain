<script lang="ts">
  // Learn's progress under the text, with the live numbers: the letter this
  // round leans on, a bar of its accuracy filling toward the line it must
  // reach, and the letter that opens then, read as a sentence: O 87% of 90% to
  // unlock C. Usually it is the newest letter, which must reach the mark (chosen
  // in Settings); when an older letter slipped under the slip line, it holds the
  // next one back and is the one shown.
  import { deep, fingerColor } from "../core/keys";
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
</script>

{#if stats && focused}
  <span class="flex items-center gap-3" title={next ? T.stats.bring(focused.char, line, next.char) : undefined}>
    <span
      class="grid size-8 place-items-center rounded-lg font-mono text-base font-semibold text-[#f5f5f7] uppercase [text-shadow:0_1px_1px_rgb(0_0_0/.35)]"
      style:background={deep(fingerColor(focused.char))}>{focused.char}</span
    >
    <span class="relative h-2 w-28 overflow-hidden rounded-full bg-track" role="img" aria-label={T.letter.accuracy(level)}>
      <!-- scaled, not widened: the bar moves on the compositor -->
      <span
        class="absolute inset-0 origin-left rounded-full transition-[scale] duration-160"
        style:background={reached ? "var(--color-good)" : fingerColor(focused.char)}
        style:scale="{Math.min(1, level / 100)} 1"
      ></span>
      <span class="absolute inset-y-0 w-0.5 bg-ink" style:left="{line}%"></span>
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
