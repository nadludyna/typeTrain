<script lang="ts">
  // Reinforce's line over the text, one row: which words (and, as dots, how
  // many rounds at the goal the next level still needs: the stats name it),
  // what kind of round (what its words are), how hard it takes a mistake, and
  // the speed goal.
  import { post } from "../core/api";
  import type { Step } from "../core/api-types";
  import { app, HARDNESS, type Hardness, keep } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import ControlLine from "../ui/ControlLine.svelte";
  import Field from "../ui/Field.svelte";
  import Picker from "../ui/Picker.svelte";
  import { toast } from "../ui/messages.svelte";
  import KindPicker from "./KindPicker.svelte";
  import { refreshReinforce, setLevel } from "./reinforce";

  const s = $derived(app.reinforce);

  // the difficulties the page has words for, each with the mistake limit the server gives it
  const difficulties = $derived(
    HARDNESS.flatMap((h) => {
      const limit = s?.difficulties.find((d) => d.name === h)?.mistakes;
      if (h !== "" && !limit) return [];
      return [{ value: h, label: T.difficulty[h], tip: limit ? T.difficulty.tip.limit(limit) : T.difficulty.tip.none }];
    }),
  );

  function setDifficulty(d: Hardness) {
    app.difficulty = d;
    keep("difficulty", d);
  }

  // the speed goal, picked by hand: the server keeps the step, and the stats follow
  function setStep(step: number) {
    post<Step>("/api/reinforce/step", { step })
      .then(refreshReinforce)
      .catch(() => toast(T.server));
  }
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
        class="flex gap-1"
        role="img"
        aria-label={T.standing(s.standing.passes, s.standing.passesUp)}
        title={T.standing(s.standing.passes, s.standing.passesUp)}
      >
        {#each Array(s.standing.passesUp) as _, i (i)}
          <span class="size-2 rounded-full {i < s.standing.passes ? 'bg-good' : 'bg-track'}"></span>
        {/each}
      </span>
    </Field>
    <Field label={T.kind.label}>
      <KindPicker mode="reinforce" spots={s.weakSpots} />
    </Field>
    <Field label={T.difficulty.label}>
      <!-- a picker, not a row of buttons: the line holds four settings in one row in every language -->
      <Picker
        label={T.difficulty.label}
        value={app.difficulty}
        pick={setDifficulty}
        options={difficulties}
      />
    </Field>
    <span class="ml-auto max-md:contents">
      <Field label={T.goal.label}>
        <Picker label={T.goal.speed} value={s.step} pick={setStep} options={s.goals.map((g, i) => ({ value: i, label: T.goal.wpm(g) }))} />
      </Field>
    </span>
  </ControlLine>
{/if}
