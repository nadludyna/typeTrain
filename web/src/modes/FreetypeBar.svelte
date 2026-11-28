<script lang="ts">
  // Freetype's line over the text: the word list, the kind of round, and the
  // round's length in words or seconds.
  import { app, keep } from "../core/state.svelte";
  import { T } from "../core/texts";
  import ControlLine from "../ui/ControlLine.svelte";
  import Field from "../ui/Field.svelte";
  import Select from "../ui/Select.svelte";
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
    <Field label={T.list}>
      <Select
        label={T.list}
        value={app.list}
        pick={pickList}
        options={s.lists.map((n) => ({ value: n, label: T.words(n) }))}
      />
    </Field>
    <Field label={T.kind.label}>
      <KindPicker mode="freetype" spots={s.weakSpots} />
    </Field>
    {#if app.kind.freetype !== "sprint"}
      <span class="ml-auto">
        <Field label={T.lenKind.label}>
          <Select
            label={T.lenKind.label}
            value={app.length}
            pick={setLength}
            options={[
              ...WORDS.map((n) => ({ value: `words-${n}`, label: T.len(`words-${n}`), group: T.lenKind.words })),
              ...SECONDS.map((n) => ({ value: `time-${n}`, label: T.len(`time-${n}`), group: T.lenKind.time })),
            ]}
          />
        </Field>
      </span>
    {/if}
  </ControlLine>
{/if}
