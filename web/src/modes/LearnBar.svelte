<script lang="ts">
  // Learn's line over the text: the newest letter in its ring, filling to the
  // mark where the next letter opens; beside it every letter by keyboard row,
  // the way typing courses name them, as one strip coloured the way the
  // keyboard is: open ones in their finger's colour, the newest ringed, the
  // next one dashed.
  import { deep, fingerColor } from "../core/keys";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts";
  import Gauge from "../ui/Gauge.svelte";

  const stats = $derived(app.learn);
  const newest = $derived(stats ? stats.letters[stats.unlocked - 1] : undefined);
  const waiting = $derived(stats ? stats.letters[stats.unlocked] : undefined);
  const byChar = $derived(new Map(stats?.letters.map((l) => [l.char, l]) ?? []));
  const rows = $derived(
    [T.rows.home, T.rows.top, T.rows.bottom].map((label, i) => ({
      label,
      letters: (app.layout?.rows[[1, 0, 2][i] ?? 0] ?? []).map((k) => k.char).filter((c) => /^[a-z]$/.test(c)),
    })),
  );
  const chip = "grid size-[26px] flex-none place-items-center rounded-[7px] font-mono text-sm font-semibold uppercase";
</script>

{#if stats && newest}
  <div
    class="flex w-full max-w-[894px] items-center gap-4 transition-opacity duration-300 {app.typing ? 'opacity-40 hover:opacity-100' : ''}"
  >
    <Gauge letter={newest.char} value={newest.level} mark={stats.mastery} color={fingerColor(newest.char)} />
    <div
      class="flex flex-1 items-end justify-between gap-4 rounded-xl bg-surface px-4 pt-2 pb-2.5 shadow-[inset_0_0_0_1px_var(--line)] max-lg:flex-wrap"
    >
      {#each rows as r, ri (r.label)}
        {#if ri > 0}<span class="mb-0.5 h-[26px] w-px self-end bg-line max-lg:hidden"></span>{/if}
        <div class="flex flex-col gap-1.5">
          <span class="caption text-[11px] whitespace-nowrap text-dim">{r.label}</span>
          <div class="flex gap-[3px]">
            {#each r.letters as c (c)}
              {@const l = byChar.get(c)}
              <span
                class="{chip} {l?.open
                  ? 'text-[#f5f5f7] [text-shadow:0_1px_1px_rgb(0_0_0/.35)]'
                  : c === waiting?.char
                    ? 'border-[1.5px] border-dashed border-accent-text text-accent-text'
                    : 'text-muted shadow-[inset_0_0_0_1px_var(--line)]'} {c === newest.char ? 'outline-2 outline-offset-1 outline-ink' : ''}"
                style:background={l?.open ? deep(fingerColor(c)) : undefined}
                title={l?.open ? T.letter.accuracy(Math.round(l.level)) : c === waiting?.char ? T.letter.next : T.letter.later}>{c}</span
              >
            {/each}
          </div>
        </div>
      {/each}
    </div>
  </div>
{/if}
