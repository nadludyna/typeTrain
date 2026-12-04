<script lang="ts">
  // The line of a mode's controls over the text, in the text's column: the
  // settings stand evenly across it, the first at the text's left edge, the
  // last at its right. On a
  // phone it stacks: one setting a row, the names in one column, the controls
  // in the next, all from one left edge.
  import type { Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();
</script>

<div
  class="flex min-h-8 w-full flex-wrap items-center justify-between gap-x-5 gap-y-2 max-md:grid max-md:grid-cols-[auto_1fr] max-md:gap-x-3 max-md:gap-y-2.5"
>
  {@render children()}
</div>
