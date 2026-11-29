<script lang="ts">
  // The line of a mode's controls over the text, in the text's column. On a
  // phone it stacks: one setting a row, the names in one column, the controls
  // in the next, all from one left edge.
  import type { Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();
</script>

<div
  class="flex min-h-8 w-full flex-wrap items-center gap-x-6 gap-y-2 max-md:grid max-md:grid-cols-[auto_1fr] max-md:gap-x-3 max-md:gap-y-2.5"
>
  {@render children()}
</div>
