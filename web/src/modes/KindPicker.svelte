<script lang="ts">
  // The kind of round in Reinforce, which is what its words are: usual, weak spots, sprint.
  // Weak spots shows only once there are some to build a round from; with none
  // left, a weak-spots choice goes back to the usual round.
  import { app, keep, type Kind } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import Segments from "../ui/Segments.svelte";

  let { mode, spots }: { mode: "reinforce"; spots: number } = $props();

  const kinds = $derived<Kind[]>(spots ? ["", "weak", "sprint"] : ["", "sprint"]);

  function pick(k: Kind) {
    app.kind[mode] = k;
    keep("kind", app.kind);
  }

  $effect(() => {
    if (!spots && app.kind[mode] === "weak") pick("");
  });
</script>

<Segments
  big
  label={T.kind.label}
  value={app.kind[mode]}
  {pick}
  options={kinds.map((k) => ({ value: k, label: T.kind[k], tip: T.kind.tip[k] }))}
/>
