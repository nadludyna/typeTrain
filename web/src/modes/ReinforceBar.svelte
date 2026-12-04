<script lang="ts">
  // Reinforce's line over the text, one row: which words (and, as dots, how
  // many rounds at the goal the next level still needs: the stats name it),
  // what kind of round, and the speed goal.
  import { post } from "../core/api";
  import type { Step } from "../core/api-types";
  import { app, keep, LIMITS } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import ControlLine from "../ui/ControlLine.svelte";
  import Field from "../ui/Field.svelte";
  import Picker from "../ui/Picker.svelte";
  import { toast } from "../ui/messages.svelte";
  import KindPicker from "./KindPicker.svelte";
  import { refreshReinforce, setLevel } from "./reinforce";

  const s = $derived(app.reinforce);

  function setLimit(n: number) {
    app.limit = n;
    keep("limit", n);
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
    <!-- a clean round's own setting, beside the kind it belongs to -->
    {#if app.kind.reinforce === "clean"}
      <Field label={T.kind.limit}>
        <Picker label={T.kind.limit} value={app.limit} pick={setLimit} options={LIMITS.map((n) => ({ value: n, label: `${n}` }))} />
      </Field>
    {/if}
    <span class="ml-auto max-md:contents">
      <Field label={T.goal.label}>
        <Picker label={T.goal.speed} value={s.step} pick={setStep} options={s.goals.map((g, i) => ({ value: i, label: T.goal.wpm(g) }))} />
      </Field>
    </span>
  </ControlLine>
{/if}
