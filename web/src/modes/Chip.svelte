<script lang="ts">
  // A small tinted label in a round's result: a measure's change (mono) or a
  // change the round made; big for the change a result leads with.
  import type { Chip } from "./look";

  let { chip, mono = false, big = false }: { chip: Chip; mono?: boolean; big?: boolean } = $props();
</script>

<span
  class="font-semibold whitespace-nowrap {big ? 'rounded-[10px] px-3.5 py-1.5 text-lg' : 'rounded-[7px] px-2.5 py-0.5 text-[15px]'} {mono
    ? 'font-mono'
    : 'font-ui'} {chip.tone}">{chip.text}</span
>
