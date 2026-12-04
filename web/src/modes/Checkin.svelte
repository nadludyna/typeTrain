<script lang="ts">
  // Learn's first visit: one question sets where you start. "Not yet" and "a
  // little" show the letters they start Learn with; "yes", you type blind
  // already, goes on to Reinforce (Learn keeps its first letters open, should
  // you come back). 1, 2 or 3 answers from the keyboard.
  import { keys } from "../core/route.svelte";
  import { post } from "../core/api";
  import type { Checkin } from "../core/api-types";
  import { deep, fingerColor } from "../core/keys";
  import { app, keep } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import { refreshLearn } from "./learn";

  const ANSWERS = ["no", "little", "yes"] as const;
  const SOME = 10; // internal/config Checkin.SomeLetters: "a little" and "yes" start here

  const start = $derived(app.learn?.unlocked ?? 6);
  const lettersFor = (a: (typeof ANSWERS)[number]) => (app.learn?.letters ?? []).slice(0, a === "no" ? start : Math.max(start, SOME));

  async function answer(a: (typeof ANSWERS)[number]) {
    await post<Checkin>("/api/learn/checkin", { answer: a });
    await refreshLearn();
    app.checkedIn = true;
    keep("checkedIn", true);
    if (a === "yes") app.go("reinforce");
  }
  keys((e) => {
    const i = ["1", "2", "3"].indexOf(e.key);
    const a = ANSWERS[i];
    if (a) {
      e.preventDefault();
      answer(a);
      return true;
    }
  });
</script>


<section class="enter flex w-full flex-col items-center gap-6 pt-6">
  <div class="flex flex-col items-center gap-2 text-center">
    <h2 class="text-[34px] font-bold text-balance">{T.checkin.title}</h2>
    <p class="text-lg font-medium text-balance text-sub">{T.checkin.why}</p>
  </div>
  <div class="grid w-full grid-cols-3 gap-4 max-md:grid-cols-1">
    {#each ANSWERS as a, i (a)}
      {@const letters = lettersFor(a)}
      <button type="button" class="card flex flex-col items-center gap-3 px-5 py-6 text-center hover:-translate-y-0.5" onclick={() => answer(a)}>
        <span class="flex items-center gap-3">
          <span class="grid size-9 place-items-center rounded-[10px] bg-accent font-mono text-lg font-semibold text-on-accent shadow-[0_3px_0_var(--accent-edge)]"
            >{i + 1}</span
          >
          <b class="text-2xl font-bold">{T.checkin[a]}</b>
        </span>
        {#if a === "yes"}
          <span class="text-[15px] font-semibold text-accent-text">{T.checkin.toReinforce}</span>
          <span class="text-[15px] font-medium text-sub">{T.what.reinforce}</span>
        {:else}
          <span class="text-[15px] font-medium text-sub">{T.checkin.start(letters.length)}</span>
          <span class="flex flex-wrap justify-center gap-1">
            {#each letters as l (l.char)}
              <span
                class="grid size-6 place-items-center rounded-md font-mono text-xs font-semibold text-[#f5f5f7] uppercase [text-shadow:0_1px_1px_rgb(0_0_0/.35)]"
                style:background={deep(fingerColor(l.char))}
                style:box-shadow="0 2px 0 color-mix(in srgb, {fingerColor(l.char)} 40%, #000)">{l.char}</span
              >
            {/each}
          </span>
        {/if}
      </button>
    {/each}
  </div>
  <p class="text-[15px] font-medium text-balance text-sub">{T.checkin.calm}</p>
</section>
