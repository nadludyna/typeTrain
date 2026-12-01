<script lang="ts">
  // Freetype's line over the text: the word list, the kind of round, and the
  // round's length in words or seconds.
  import { app, keep } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import ControlLine from "../ui/ControlLine.svelte";
  import Field from "../ui/Field.svelte";
  import Picker from "../ui/Picker.svelte";
  import { refreshFreetype, setList } from "./freetype";
  import KindPicker from "./KindPicker.svelte";

  const WORDS = [10, 15, 20, 30, 50, 100];
  const SECONDS = [15, 30, 60];

  const s = $derived(app.freetype);

  function setLength(id: string) {
    app.length = id;
    keep("length", id);
  }

  async function pickList(n: number) {
    setList(n);
    await refreshFreetype();
  }
</script>

{#if s}
  <ControlLine>
    <Field label={T.level.label}>
      <Picker
        label={T.level.label}
        value={app.list}
        pick={pickList}
        options={s.lists.map((n) => ({ value: n, label: T.words(n) }))}
      />
    </Field>
    <Field label={T.kind.label}>
      <KindPicker mode="freetype" spots={s.weakSpots} />
    </Field>
    {#if app.kind.freetype !== "sprint"}
      <span class="ml-auto max-md:contents">
        <Field label={T.lenKind.label}>
          <Picker
            label={T.lenKind.label}
            value={app.length}
            pick={setLength}
            options={[
              ...WORDS.map((n) => ({ value: `words-${n}`, label: T.len(`words-${n}`)})),
              ...SECONDS.map((n) => ({ value: `time-${n}`, label: T.len(`time-${n}`)})),
            ]}
          />
        </Field>
      </span>
    {/if}
  </ControlLine>
{/if}
