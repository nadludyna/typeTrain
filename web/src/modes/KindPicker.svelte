<script lang="ts">
  // The kind of round in Reinforce and Freetype: usual, weak spots, clean, sprint.
  // Weak spots shows only once there are some to build a round from; with none
  // left, a weak-spots choice goes back to the usual round.
  import { app, keep, type Kind } from "../core/state.svelte";
  import { T } from "../core/texts.svelte";
  import Segments from "../ui/Segments.svelte";

  let { mode, spots }: { mode: "reinforce" | "freetype"; spots: number } = $props();

  const kinds = $derived<Kind[]>(spots ? ["", "weak", "clean", "sprint"] : ["", "clean", "sprint"]);

  function pick(k: Kind) {
    app.kind[mode] = k;
    keep("kind", app.kind);
  }

  $effect(() => {
    if (!spots && app.kind[mode] === "weak") pick("");
  });
</script>

<Segments
  label={T.kind.label}
  value={app.kind[mode]}
  {pick}
  options={kinds.map((k) => ({ value: k, label: T.kind[k], tip: T.kind.tip[k] }))}
/>
