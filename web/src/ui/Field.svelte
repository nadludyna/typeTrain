<script lang="ts">
  // One setting in the line over the text: its name, small, then the control.
  import type { Snippet } from "svelte";

  let { label, children }: { label: string; children: Snippet } = $props();
</script>

<span class="flex items-center gap-2">
  <span class="caption text-xs whitespace-nowrap text-dim">{label}</span>
  {@render children()}
</span>
