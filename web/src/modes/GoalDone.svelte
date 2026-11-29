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
  <span class="grid size-14 place-items-center rounded-full bg-good/15 text-3xl text-good">✓</span>
  <h2 class="text-[28px] leading-tight font-bold">{T.goalDone.title}</h2>
  <p class="text-lg font-medium text-sub">{T.goalDone.text}</p>
  <button type="button" class="primary mt-2" onclick={done}>{T.goalDone.keep}</button>
  <span class="text-sm font-medium text-sub">press <b class="font-mono text-ink">enter</b></span>
</section>
