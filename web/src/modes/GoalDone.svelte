<script lang="ts">
  // The daily goal is reached: said once, between rounds. Practice goes on
  // the moment you want it to.
  import { layer, Rank } from "../core/route.svelte";
  import { T } from "../core/texts.svelte";

  let { done }: { done: () => void } = $props();
  layer(Rank.card, (e) => {
    if (e.key === "Enter" || e.key === " " || e.key === "Tab") {
      e.preventDefault();
      done();
    }
  });
</script>


<section class="pop card flex w-full max-w-[640px] flex-col items-center gap-4 self-center px-8 py-8 text-center" role="status">
  <span class="grid size-14 place-items-center rounded-full bg-good/15 text-good"
    ><svg class="size-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
      ><path d="M5 12.5l4.5 4.5L19 7.5" /></svg
    ></span
  >
  <h2 class="text-[28px] leading-tight font-bold">{T.goalDone.title}</h2>
  <p class="text-lg font-medium text-sub">{T.goalDone.text}</p>
  <button type="button" class="primary mt-2" onclick={done}>{T.goalDone.keep}</button>
  <!-- the key for the button, as a chip like every key on the page: no word around it to translate -->
  <kbd class="kbd" aria-hidden="true">enter</kbd>
</section>
