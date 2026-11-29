<script lang="ts">
  // Learn's ring, under the text with the live numbers: the newest letter,
  // filling to the mark where the next letter opens. The mark is the accuracy
  // that opens it: the wheel over the ring, or its arrows, move it among the
  // choices.
  import { fingerColor } from "../core/keys";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import Gauge from "../ui/Gauge.svelte";
  import Picker from "../ui/Picker.svelte";
  import { setMastery } from "./learn";

  const stats = $derived(app.learn);
  const newest = $derived(stats ? stats.letters[stats.unlocked - 1] : undefined);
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
</script>

{#if stats && newest}
  <Picker
    label={T.letter.mastery}
    value={stats.mastery}
    pick={setMastery}
    options={stats.masteries.map((m) => ({ value: m, label: `${m}%` }))}
  >
    <Gauge letter={newest.char} value={level} mark={stats.mastery} color={fingerColor(newest.char)} size={60} />
  </Picker>
{/if}
