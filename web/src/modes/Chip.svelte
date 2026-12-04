<script lang="ts">
  // A small tinted label in a round's result: a measure's change (mono) or a
  // change the round made.
  import type { Chip } from "./look";

  let { chip, mono = false }: { chip: Chip; mono?: boolean } = $props();
</script>

<span
  class="font-semibold whitespace-nowrap rounded-[7px] px-2.5 py-0.5 text-[15px] {mono
    ? 'font-mono'
    : 'font-ui'} {chip.tone}">{chip.text}</span
>
