<script lang="ts">
  // The line of a mode's controls over the text, in the text's column. While
  // a round runs it steps back; pointing at it brings it back.
  import type { Snippet } from "svelte";
  import { app } from "../core/state.svelte";

  let { children }: { children: Snippet } = $props();
</script>

<div
  class="flex min-h-8 w-full max-w-[894px] flex-wrap items-center gap-x-6 gap-y-2 transition-opacity duration-300 {app.typing
    ? 'opacity-40 hover:opacity-100'
    : ''}"
>
  {@render children()}
</div>
