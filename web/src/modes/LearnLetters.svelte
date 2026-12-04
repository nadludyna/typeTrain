<script lang="ts">
  // Learn's letters over the text, in the order they open: the open ones in
  // their finger's colour, the one this round leans on ringed (the letter the
  // text marks), the next one outlined, the rest quiet. What Learn is doing,
  // at a glance. An open letter is also a switch: a click makes the rounds
  // lean on it (a dot marks it), and a click on it again gives the choice
  // back to Learn.
  import { deep, fingerColor } from "../core/keys";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import { learnFocus } from "./learn";

  const learn = $derived(app.learn);
  const focus = $derived(learnFocus());
  const tile = "grid size-[30px] place-items-center rounded-lg font-mono text-base font-semibold uppercase max-md:size-[22px] max-md:rounded-[6px] max-md:text-xs";
  import { tip } from "../ui/tip";
</script>

{#if learn}
  <div class="flex w-full justify-between gap-[3px] max-md:flex-wrap max-md:justify-start" role="group" aria-label={T.letter.openOf(learn.unlocked, learn.letters.length)}>
    {#each learn.letters as l, i (l.char)}
      {#if l.open}
        {@const picked = l.char === app.learnPick}
        <button
          type="button"
          class="{tile} relative cursor-pointer text-[#f5f5f7] [text-shadow:0_1px_1px_rgb(0_0_0/.35)] {l.char === focus ? 'outline-2 outline-offset-2 outline-accent' : 'hover:outline-2 hover:outline-offset-2 hover:outline-line'}"
          style:background={deep(fingerColor(l.char))}
          aria-pressed={picked}
          use:tip={`${T.letter.accuracy(Math.round(l.level))}. ${picked ? T.letter.unpick : T.letter.pick}`}
          onclick={() => app.pickLetter(l.char)}
          >{l.char}{#if picked}<span class="absolute -bottom-[9px] left-1/2 size-1 -translate-x-1/2 rounded-full bg-accent max-md:hidden" aria-hidden="true"></span>{/if}</button
        >
      {:else}
        <span
          class="{tile} {i === learn.unlocked ? 'text-accent-text shadow-[inset_0_0_0_1.5px_currentColor]' : 'text-muted shadow-[inset_0_0_0_1px_var(--line)]'}"
          use:tip={i === learn.unlocked ? T.letter.next : undefined}>{l.char}</span
        >
      {/if}
    {/each}
  </div>
{/if}
