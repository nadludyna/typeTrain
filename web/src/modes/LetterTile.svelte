<script lang="ts">
  // A letter of Learn's road as a tile: an open one in its finger's colour,
  // the next one outlined, a later one quiet. The place it stands in gives
  // its size, so the same tile fits a row of letters and a line of text.
  import { deep, fingerColor } from "../core/keys";

  let {
    char,
    state,
    title,
    class: size,
  }: { char: string; state: "open" | "next" | "later"; title?: string; class: string } = $props();
</script>

<span
  class="place-items-center font-mono font-semibold uppercase {state === 'open'
    ? 'text-[#f5f5f7] [text-shadow:0_1px_1px_rgb(0_0_0/.35)]'
    : state === 'next'
      ? 'text-accent-text shadow-[inset_0_0_0_1.5px_currentColor]'
      : 'text-muted shadow-[inset_0_0_0_1px_var(--line)]'} {size}"
  style:background={state === "open" ? deep(fingerColor(char)) : undefined}
  {title}>{char}</span
>
