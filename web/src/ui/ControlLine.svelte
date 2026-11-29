<script lang="ts">
  // The line of a mode's controls over the text, in the text's column.
  import type { Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();
</script>

<div
  class="flex min-h-8 w-full max-w-[894px] flex-wrap items-center gap-x-6 gap-y-2"
>
  {@render children()}
</div>
