<script lang="ts">
  // Reinforce's line over the text: which words (and how close the next
  // level is), what kind of round, and the speed goal.
  import { post } from "../core/api";
  import type { Step } from "../core/api-types";
  import { app } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import ControlLine from "../ui/ControlLine.svelte";
  import Field from "../ui/Field.svelte";
  import Picker from "../ui/Picker.svelte";
  import { wheel } from "../ui/wheel";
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
  const stepper =
    "grid size-[30px] place-items-center rounded-lg bg-raised text-base font-semibold hover:text-accent-text disabled:opacity-40";
</script>

{#if s}
  <ControlLine>
    <Field label={T.level.label}>
      <Picker
        label={T.level.label}
        value={app.level}
        pick={setLevel}
        options={s.wordLevels.map((n, i) => ({ value: i + 1, label: T.words(n) }))}
      />
      <span
        class="flex items-center gap-2 text-[13px] font-medium whitespace-nowrap text-sub max-md:whitespace-normal"
        role="img"
        aria-label={T.standing(s.standing.passes, s.standing.passesUp)}
        title={T.standing(s.standing.passes, s.standing.passesUp)}
      >
        <span class="flex gap-1">
          {#each Array(s.standing.passesUp) as _, i (i)}
            <span class="size-2 rounded-full {i < s.standing.passes ? 'bg-good' : 'bg-track'}"></span>
          {/each}
        </span>
        {#if nextLevel}{T.toNext(left, T.words(nextLevel))}{/if}
      </span>
    </Field>
    <Field label={T.kind.label}>
      <KindPicker mode="reinforce" spots={s.weakSpots} />
    </Field>
    <span class="ml-auto max-md:contents">
      <Field label={T.goal.label}>
        <span
          class="flex items-center gap-0.5"
          role="group"
          aria-label={T.goal.label}
          use:wheel={(by) => {
            if (by < 0 ? s.step > 0 : s.step < s.lastStep) step(by);
          }}
        >
          <button type="button" class={stepper} aria-label={T.goal.down} disabled={s.step === 0} onclick={() => step(-1)}>−</button>
          <span class="min-w-[64px] text-center font-mono text-sm font-semibold whitespace-nowrap tabular-nums"
            >{s.goal} <span class="font-medium text-dim">{T.live.wpm}</span></span
          >
          <button type="button" class={stepper} aria-label={T.goal.up} disabled={s.step === s.lastStep} onclick={() => step(1)}>+</button>
        </span>
      </Field>
    </span>
  </ControlLine>
{/if}
