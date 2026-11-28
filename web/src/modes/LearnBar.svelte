<script lang="ts">
  // Learn's bar over the text: the newest letter in its ring, filling to the
  // mark where the next letter opens, then every letter by keyboard row, the
  // way typing courses name them: open ones carry their finger's colour,
  // the newest is filled, the next one waits outlined.
  import { fingerColor } from "../core/keys";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts";
  import Gauge from "../ui/Gauge.svelte";
  import Group from "../ui/Group.svelte";

  const stats = $derived(app.learn);
  const newest = $derived(stats ? stats.letters[stats.unlocked - 1] : undefined);
  const waiting = $derived(stats ? stats.letters[stats.unlocked] : undefined);
  const byChar = $derived(new Map(stats?.letters.map((l) => [l.char, l]) ?? []));
  const groups = $derived(
    [T.rows.home, T.rows.top, T.rows.bottom].map((label, i) => ({
      label,
      letters: (app.layout?.rows[[1, 0, 2][i] ?? 0] ?? []).map((k) => k.char).filter((c) => /^[a-z]$/.test(c)),
    })),
  );
</script>

{#if stats && newest}
  <div class="flex w-full max-w-[1008px] items-end justify-between gap-3 max-md:flex-wrap">
    <div class="max-lg:hidden"><Gauge letter={newest.char} value={newest.level} mark={stats.mastery} color={fingerColor(newest.char)} /></div>
    {#each groups as g (g.label)}
      <Group label={g.label}>
        <div class="flex gap-[3px]">
          {#each g.letters as c (c)}
            {@const l = byChar.get(c)}
            {@const isNewest = c === newest.char}
            <span
              class="relative flex size-[26px] items-center justify-center overflow-hidden rounded-[7px] font-mono text-sm font-semibold uppercase max-lg:size-5 max-lg:rounded-[5px] max-lg:text-xs {isNewest
                ? 'bg-accent text-on-accent'
                : c === waiting?.char
                  ? 'text-accent-text shadow-[inset_0_0_0_1.5px_currentColor]'
                  : l?.open
                    ? 'bg-raised text-ink shadow-[inset_0_0_0_1px_var(--line)]'
                    : 'text-muted shadow-[inset_0_0_0_1px_var(--line)]'}"
              title={l?.open ? T.letter.accuracy(Math.round(l.level)) : c === waiting?.char ? T.letter.next : T.letter.later}
              >{c}{#if l?.open && !isNewest}<span class="absolute inset-x-0 bottom-0 h-[3px]" style:background={fingerColor(c)}></span>{/if}</span
            >
          {/each}
        </div>
      </Group>
    {/each}
  </div>
{/if}
