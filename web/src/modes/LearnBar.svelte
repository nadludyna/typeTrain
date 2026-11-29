<script lang="ts">
  // Learn's line over the text: the newest letter in its ring, filling to the
  // mark where the next letter opens; beside it every letter by keyboard row,
  // the way typing courses name them, as one strip coloured the way the
  // keyboard is: open ones in their finger's colour, the newest ringed, the
  // next one dashed. Each row is its own card. The ring's mark is the
  // accuracy that opens the next letter: the wheel over it, or its arrows,
  // move it among the choices.
  import { deep, fingerColor } from "../core/keys";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import Gauge from "../ui/Gauge.svelte";
  import Picker from "../ui/Picker.svelte";
  import { setMastery } from "./learn";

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
  // While you type, the ring moves with this round: its own accuracy on the letter weighs in more the
  // more you press it. The saved level replaces it when the round is in. Whole percents: the ring is
  // drawn again only when the number on it changes.
  const level = $derived.by(() => {
    if (!newest) return 0;
    const [right = 0, all = 0] = app.liveLetters[newest.char] ?? [];
    if (!all) return Math.round(newest.level);
    const w = all / (all + 20);
    return Math.round(newest.level * (1 - w) + (right / all) * 100 * w);
  });
  // Where each letter sits in the strip, read once and again on resize, so a press only moves the ring.
  let strip = $state<HTMLElement>();
  let good = $state<HTMLElement>();
  let bad = $state<HTMLElement>();
  let spots = new Map<string, [number, number]>();
  $effect(() => {
    if (!strip) return;
    const read = () => {
      spots = new Map(
        [...(strip?.querySelectorAll<HTMLElement>("[data-ch]") ?? [])].map((el) => [el.dataset.ch ?? "", [el.offsetLeft - 3, el.offsetTop - 3]]),
      );
    };
    read();
    const watch = new ResizeObserver(read);
    watch.observe(strip);
    return () => watch.disconnect();
  });
  $effect(() => {
    const hit = app.lastPress;
    const at = hit && spots.get(hit.ch);
    const ring = hit?.ok ? good : bad;
    if (!hit || !at || !ring) return;
    // a ring of each colour, so a press only moves one and fades it: nothing is painted again
    ring.animate(
      [
        { translate: `${at[0]}px ${at[1]}px`, opacity: 1 },
        { translate: `${at[0]}px ${at[1]}px`, opacity: 0 },
      ],
      { duration: 350, easing: "ease-out" },
    );
  });
  const RING = "pointer-events-none absolute top-0 left-0 size-8 rounded-[9px] border-[3px] opacity-0 will-change-[translate,opacity]";
  const chip = "grid size-[26px] flex-none place-items-center rounded-[7px] font-mono text-sm font-semibold uppercase";
</script>

{#if stats && newest}
  <div class="flex w-full items-center gap-3">
    <Picker
      label={T.letter.mastery}
      value={stats.mastery}
      pick={setMastery}
      options={stats.masteries.map((m) => ({ value: m, label: `${m}%` }))}
    >
      <Gauge letter={newest.char} value={level} mark={stats.mastery} color={fingerColor(newest.char)} />
    </Picker>
    <div
      bind:this={strip}
      class="relative flex flex-1 justify-between gap-1 will-change-transform max-md:flex-wrap"
    >
      <!-- a ring moves to the letter just typed and fades: the green one for right, the red one for wrong -->
      <span bind:this={good} aria-hidden="true" class="{RING} border-good"></span>
      <span bind:this={bad} aria-hidden="true" class="{RING} border-bad"></span>
      {#each rows as r (r.label)}
        <div class="flex flex-col gap-1.5 rounded-xl bg-surface px-2 pt-2 pb-2.5 shadow-[inset_0_0_0_1px_var(--line)]">
          <span class="caption text-[11px] whitespace-nowrap text-dim">{r.label}</span>
          <div class="flex gap-[3px]">
            {#each r.letters as c (c)}
              {@const l = byChar.get(c)}
              <span
                data-ch={c}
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

