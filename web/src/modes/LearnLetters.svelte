<script lang="ts">
  // Learn's letters over the text, in the order they open: the open ones in
  // their finger's colour, the one this round leans on ringed (the letter the
  // text marks), the next one outlined, the rest quiet. What Learn is doing,
  // at a glance; at its end, where a letter opens.
  import { deep, fingerColor } from "../core/keys";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import Field from "../ui/Field.svelte";
  import Picker from "../ui/Picker.svelte";
  import { learnFocus, setMastery } from "./learn";

  const learn = $derived(app.learn);
  const focus = $derived(learnFocus());
</script>

{#if learn}
  <div class="flex w-full items-center gap-6 max-md:flex-col max-md:items-start max-md:gap-2.5">
  <div class="flex flex-1 justify-between gap-[3px] max-md:flex-wrap max-md:justify-start" role="img" aria-label={T.letter.openOf(learn.unlocked, learn.letters.length)}>
    {#each learn.letters as l, i (l.char)}
      {@const ringed = l.open && l.char === focus}
      <span
        class="grid size-6 place-items-center rounded-[6px] font-mono text-[13px] font-semibold uppercase max-md:size-[22px] max-md:text-xs {l.open
          ? 'text-[#f5f5f7] [text-shadow:0_1px_1px_rgb(0_0_0/.35)]'
          : i === learn.unlocked
            ? 'text-accent-text shadow-[inset_0_0_0_1.5px_currentColor]'
            : 'text-muted shadow-[inset_0_0_0_1px_var(--line)]'} {ringed ? 'outline-2 outline-offset-2 outline-accent' : ''}"
        style:background={l.open ? deep(fingerColor(l.char)) : undefined}
        title={l.open ? T.letter.accuracy(Math.round(l.level)) : i === learn.unlocked ? T.letter.next : T.letter.later}>{l.char}</span
      >
    {/each}
  </div>
  <!-- where a letter opens: Learn's own setting, on Learn's screen, as Reinforce's goal is on its -->
  <Field label={T.letter.unlockAt}>
    <Picker
      label={T.letter.mastery}
      value={learn.mastery}
      pick={setMastery}
      options={learn.masteries.map((m) => ({ value: m, label: `${m}%` }))}
    />
  </Field>
  </div>
{/if}
