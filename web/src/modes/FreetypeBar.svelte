<script lang="ts">
  // Freetype's bar in three framed groups: the word list, the kind of round,
  // and the round's length in words or seconds.
  import { app, keep } from "../core/state.svelte";
  import { T } from "../core/texts";
  import Group from "../ui/Group.svelte";
  import Segments from "../ui/Segments.svelte";
  import { refreshFreetype, setList } from "./freetype";
  import KindPicker from "./KindPicker.svelte";

  const WORDS = [10, 15, 20, 30, 50, 100];
  const SECONDS = [15, 30, 60];

  const s = $derived(app.freetype);
  const kind = $derived(app.length.startsWith("time") ? "time" : "words");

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
  <div class="flex w-full max-w-[1008px] flex-wrap items-stretch justify-between gap-3">
    <Group label={T.list}>
      <Segments
        label={T.list}
        value={app.list}
        pick={pickList}
        color="#5db2f7"
        mono
        options={s.lists.map((n) => ({ value: n, label: T.words(n), tip: T.level.tip(n) }))}
      />
    </Group>
    <Group label={T.kind.label}>
      <KindPicker mode="freetype" spots={s.weakSpots} />
    </Group>
    {#if app.kind.freetype !== "sprint"}
      <Group label={T.lenKind.label}>
        <div class="flex items-center gap-2">
          <Segments
            label={T.lenKind.label}
            value={kind}
            pick={(k) => setLength(k === "time" ? "time-30" : "words-30")}
            options={[
              { value: "words", label: T.lenKind.words },
              { value: "time", label: T.lenKind.time },
            ]}
          />
          <span class="h-5 w-px bg-line"></span>
          <Segments
            label={T.lenKind.label}
            value={app.length}
            pick={setLength}
            mono
            options={(kind === "time" ? SECONDS : WORDS).map((n) => {
              const id = `${kind}-${n}`;
              return { value: id, label: `${n}`, tip: T.len(id) };
            })}
          />
        </div>
      </Group>
    {/if}
  </div>
{/if}
