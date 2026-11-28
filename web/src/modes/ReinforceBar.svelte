<script lang="ts">
  // Reinforce's bar in three framed groups: which words, what kind of round,
  // and the speed goal with how close the rounds are to the next level.
  import { post } from "../core/api";
  import type { Step } from "../core/api-types";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts";
  import Group from "../ui/Group.svelte";
  import Segments from "../ui/Segments.svelte";
  import KindPicker from "./KindPicker.svelte";
  import { refreshReinforce, setLevel } from "./reinforce";

  const s = $derived(app.reinforce);
  const nextLevel = $derived(s?.wordLevels[app.level]);
  const left = $derived(s ? Math.max(0, s.standing.passesUp - s.standing.passes) : 0);

  async function step(by: number) {
    if (!s) return;
    await post<Step>("/api/reinforce/step", { step: Math.min(s.lastStep, Math.max(0, s.step + by)) });
    await refreshReinforce();
  }
  const stepper = "grid size-[30px] place-items-center rounded-lg bg-raised text-base font-semibold hover:text-accent-text disabled:opacity-40";
</script>

{#if s}
  <div class="flex w-full max-w-[1008px] items-stretch justify-between gap-2 max-lg:flex-wrap">
    <Group label={T.level.label}>
      {#snippet aside()}
        <span class="flex items-center gap-2 text-[13px] font-medium whitespace-nowrap text-sub" role="img" aria-label={T.standing(s.standing.passes, s.standing.passesUp)}>
          <span class="flex gap-1">
            {#each Array(s.standing.passesUp) as _, i (i)}
              <span class="size-2 rounded-full {i < s.standing.passes ? 'bg-good' : 'bg-track'}"></span>
            {/each}
          </span>
          {#if nextLevel}{T.toNext(left, T.words(nextLevel))}{/if}
        </span>
      {/snippet}
      <Segments
        label={T.level.label}
        value={app.level}
        pick={setLevel}
        color="#e99355"
        mono
        options={s.wordLevels.map((n, i) => ({ value: i + 1, label: T.words(n), tip: T.level.tip(n) }))}
      />
    </Group>
    <Group label={T.kind.label}>
      <KindPicker mode="reinforce" spots={s.weakSpots} />
    </Group>
    <Group label={T.goal.label}>
      <div class="flex items-center gap-0.5" role="group" aria-label={T.goal.label}>
          <button type="button" class={stepper} aria-label={T.goal.down} disabled={s.step === 0} onclick={() => step(-1)}>−</button>
          <span class="min-w-[64px] px-0.5 text-center font-mono text-[15px] font-semibold whitespace-nowrap tabular-nums"
            >{s.goal} <span class="font-medium text-dim">{T.live.wpm}</span></span
          >
          <button type="button" class={stepper} aria-label={T.goal.up} disabled={s.step === s.lastStep} onclick={() => step(1)}>+</button>
      </div>
    </Group>
  </div>
{/if}
